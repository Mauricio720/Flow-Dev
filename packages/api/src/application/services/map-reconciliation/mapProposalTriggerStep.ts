import type { MapProposalRunRecord, MapReconciliationDao, MapReconciliationRead, MapReconciliationRecord } from "../../database/dao/mapReconciliationDao";
import type { MapAutoConclusion } from "./mapAutoConclusion";
import type { PublicationDao } from "../../database/dao/publicationDao";
import type { ReviewCycleDao } from "../../database/dao/reviewCycleDao";
import type { WorkCodeService } from "../worktrees/workCodeService";
import type { TickStep } from "../terminal/sessionTickStep";
import type { MapProposalTriggerCandidate, MapProposalTriggerDao } from "../../database/dao/mapProposalTriggerDao";

type ProposalRequest = { candidate: MapProposalTriggerCandidate; codeTree: string; regressionSessionId: string; actorId: string; agent: string; model: string; effort: string | null };

export class MapProposalTriggerStep implements TickStep {
  readonly name = "map_proposal_trigger";
  constructor(private readonly deps: { triggers: MapProposalTriggerDao; reviews: Pick<ReviewCycleDao, "findLatestByKind">; publications: Pick<PublicationDao, "lastOpenedForTask">; code: Pick<WorkCodeService, "current">; reconciliations: Pick<MapReconciliationDao, "ensureForTree" | "createRun" | "read" | "finishRun" | "attachSession" | "decideRemovedTargets" | "reopen">; conclusion?: Pick<MapAutoConclusion, "attempt">; launch: (input: { candidate: MapProposalTriggerCandidate; codeTree: string; regressionSessionId: string; run: MapProposalRunRecord; actorId: string; agent: string; model: string; effort: string | null }) => Promise<string>; hostId: string }) {}
  async run() {
    for (const candidate of await this.deps.triggers.candidates(this.deps.hostId)) await this.checkCandidate(candidate);
  }
  private async checkCandidate(candidate: MapProposalTriggerCandidate) {
    const regression = await this.deps.reviews.findLatestByKind(candidate.taskId, "regression");
    if (!regression || !isAccepted(regression.state) || !regression.codeTree || !regression.endedAt) return;
    const publication = await this.deps.publications.lastOpenedForTask(candidate.taskId);
    if (publication && regression.endedAt <= (publication.finishedAt ?? publication.startedAt)) return;
    const codeTree = await this.deps.code.current(candidate);
    if (codeTree !== regression.codeTree) return;
    const regressionSessionId = regression.executeSessionId ?? regression.reviewSessionId;
    if (!regressionSessionId) return;
    await this.ensureProposal({ candidate, codeTree, regressionSessionId, actorId: regression.startedBy, agent: regression.executor.agent, model: regression.executor.model, effort: regression.executor.effort });
  }
  private async ensureProposal(input: ProposalRequest) {
    const { candidate, codeTree } = input;
    const scope = { taskId: candidate.taskId, projectId: candidate.projectId, codeTree };
    const reconciliation = await this.deps.reconciliations.ensureForTree(scope);
    const read = await this.deps.reconciliations.read(scope);
    await this.decideRemoved(candidate, reconciliation, read);
    const active = read?.run && isActive(read.run.state) ? read.run : null;
    if (active?.hostId === this.deps.hostId) return this.resume(active, input);
    if (active && !await this.deps.reconciliations.finishRun({ id: active.id, state: "failed", reason: "O trabalho mudou de máquina durante a proposta.", revision: active.revision })) return;
    const missing = this.missingTargets(candidate, read);
    if (!missing.length) return this.concludeRemoved(input, reconciliation);
    if (reconciliation.state === "concluded") await this.deps.reconciliations.reopen(reconciliation.id);
    const run = await this.deps.reconciliations.createRun({ reconciliationId: reconciliation.id, linkIds: missing, request: "Propor atualização dos alvos vinculados", hostId: this.deps.hostId, requestedBy: input.actorId, agent: input.agent, model: input.model, effort: input.effort });
    if (run) await this.launchRun(run, input);
  }
  private async decideRemoved(candidate: MapProposalTriggerCandidate, reconciliation: MapReconciliationRecord, read: MapReconciliationRead | null) {
    const linkIds = candidate.removedLinkIds.filter((linkId) => !read?.proposals.some((proposal) => proposal.linkId === linkId && proposal.decision));
    if (linkIds.length) await this.deps.reconciliations.decideRemovedTargets({ reconciliationId: reconciliation.id, linkIds, at: new Date() });
  }
  private async resume(active: MapProposalRunRecord, input: ProposalRequest) {
    if (active.linkIds?.every((linkId) => input.candidate.removedLinkIds.includes(linkId))) {
      await this.deps.reconciliations.finishRun({ id: active.id, state: "ready", revision: active.revision });
      return;
    }
    if (active.state === "queued") await this.launchRun(active, input);
  }
  private missingTargets(candidate: MapProposalTriggerCandidate, read: MapReconciliationRead | null) {
    const skipped = new Set([...candidate.removedLinkIds, ...(read?.proposals.map((proposal) => proposal.linkId) ?? [])]);
    if (read?.run?.state === "failed" && read.run.hostId === this.deps.hostId) read.run.linkIds?.forEach((linkId) => skipped.add(linkId));
    return candidate.linkIds.filter((linkId) => !skipped.has(linkId));
  }
  private async concludeRemoved(input: ProposalRequest, reconciliation: MapReconciliationRecord) {
    const { linkIds, removedLinkIds } = input.candidate;
    if (reconciliation.state === "concluded" || !linkIds.every((linkId) => removedLinkIds.includes(linkId))) return;
    await this.deps.conclusion?.attempt({ reconciliation, actorId: input.actorId });
  }
  private async launchRun(run: MapProposalRunRecord, input: ProposalRequest) {
    try {
      const sessionId = await this.deps.launch({ ...input, run });
      const attached = await this.deps.reconciliations.attachSession({ id: run.id, sessionId, revision: run.revision });
      if (!attached) throw new Error("A sessão da proposta não pôde ser anexada.");
    } catch (error) {
      await this.deps.reconciliations.finishRun({ id: run.id, state: "failed", reason: error instanceof Error ? error.message : "Não foi possível abrir a sessão de proposta.", revision: run.revision });
    }
  }
}

function isActive(state: string) {
  return state === "queued" || state === "generating";
}

function isAccepted(state: string) {
  return state === "approved" || state === "accepted";
}
