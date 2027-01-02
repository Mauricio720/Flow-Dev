import { asc, eq, inArray } from "drizzle-orm";
import type { Database } from "../database/client";
import type { MapProposalRunRecord, SessionReference } from "../../application/database/dao/mapReconciliationDao";
import { describeMapIndex } from "../application-map/mapPromptIndex";
import { DrizzleMapDao } from "../database/dao/application-map/drizzleMapDao";
import { taskMapLinks, taskMapProposalRuns, taskMapReconciliations } from "../database/schema";
import { readProposalHistory } from "../database/dao/map-reconciliation/mapProposalHistory";
import type { DrizzleTerminalSessionDao } from "../database/dao/terminal/drizzleTerminalSessionDao";
import { GitBranchOrigin } from "../worktrees/gitBranchOrigin";
import { mapProposalPrompt, type MapProposalPromptInput } from "../../application/services/map-reconciliation/mapProposalPrompt";
import { mapProposalData } from "../../application/services/map-reconciliation/mapProposalData";
import type { MapProposalTriggerCandidate } from "../../application/database/dao/mapProposalTriggerDao";
import { mapProposalReportContract } from "./mapProposalReport";
import { mapSessionReferences } from "./mapSessionReferences";
import { mapPreviousDecisions, mapTargetPrompts } from "./mapProposalPromptData";

export class MapProposalContextLoader {
  constructor(private readonly database: Database, private readonly sessions: Pick<DrizzleTerminalSessionDao, "findById" | "approvedPlanning">) {}
  async load(input: { candidate: MapProposalTriggerCandidate; run: MapProposalRunRecord; regressionSessionId: string; codeTree: string }) {
    const [source, planning, links, snapshot] = await Promise.all([this.sessions.findById(input.regressionSessionId), this.sessions.approvedPlanning(input.candidate.taskId), this.links(input.candidate.linkIds), new DrizzleMapDao(this.database).snapshot(input.candidate.projectId)]);
    if (!source || !planning || !snapshot) throw new Error("O contexto da Regressão ou do mapa não está disponível.");
    const baseBranch = await new GitBranchOrigin().defaultBase({ checkoutRoot: source.checkoutPath, branch: source.branch ?? "" });
    const references = mapSessionReferences(snapshot, links);
    await this.remember(input.run.id, references);
    const targets = mapTargetPrompts({ references, links, snapshot, linkIds: input.run.linkIds });
    const index = describeMapIndex(snapshot, references.filter((reference) => !reference.linkId)).map(({ id, ...reference }) => reference);
    const history = await readProposalHistory(this.database, await this.reconciliation(input.run));
    const decisions = mapPreviousDecisions({ history, references, snapshot });
    const prompt: MapProposalPromptInput = { issue: planning.issue, codeTree: input.codeTree, baseBranch: baseBranch ?? "main", runId: input.run.id, request: input.run.request, targets, index, decisions };
    const contract = mapProposalReportContract();
    return { folder: source.checkoutPath, actorId: source.userId, prompt: mapProposalPrompt(prompt, contract), dataFile: mapProposalData(prompt, contract.schema) };
  }
  private links(linkIds: string[]) {
    return this.database.select().from(taskMapLinks).where(inArray(taskMapLinks.id, linkIds)).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id));
  }
  private async remember(runId: string, references: SessionReference[]) {
    await this.database.update(taskMapProposalRuns).set({ itemReferences: references }).where(eq(taskMapProposalRuns.id, runId));
  }
  private async reconciliation(run: MapProposalRunRecord) {
    const [found] = await this.database.select().from(taskMapReconciliations).where(eq(taskMapReconciliations.id, run.reconciliationId)).limit(1);
    if (!found) throw new Error("A reconciliação do mapa não está disponível.");
    return found;
  }
}
