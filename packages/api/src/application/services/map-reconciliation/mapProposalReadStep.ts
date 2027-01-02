import type { MapProposalRecord, MapProposalRunRecord, MapReconciliationDao } from "../../database/dao/mapReconciliationDao";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { SessionControlDao } from "../../terminal/sessionInteractionPorts";
import type { MapProposalReportFiles } from "../../map-reconciliation/mapProposalReportFiles";
import type { TickStep } from "../terminal/sessionTickStep";
import { mapProposalOutcome } from "./mapProposalOutcome";
import { reportOperationCount, settleMapProposal } from "./mapProposalSettlement";
import { MapProposalLog } from "./mapProposalLog";
import type { ScopeProposalsInput } from "./proposalScope";
import type { AutoConclusionTarget, MapAutoConclusion } from "./mapAutoConclusion";
import type { MapProposalReport, ParseMapProposalReport } from "../../map-reconciliation/mapProposalReport";
import type { ProposalHistory } from "./priorProposals";
import { waitsForNoClick } from "./keptDecisions";

export type MapProposalReadContext = { scope: Omit<ScopeProposalsInput, "report">; previous: MapProposalRecord[]; conclusion?: ConclusionContext };
type ConclusionContext = { reconciliation: AutoConclusionTarget["reconciliation"]; openLinkIds: string[]; history: () => Promise<ProposalHistory> };
type ReadStepDeps = { runs: Pick<MapReconciliationDao, "listActiveByHost" | "finishRun" | "saveProposals">; sessions: Pick<ReviewCycleWorkerDao, "sessionTurn">; controls: Pick<SessionControlDao, "requestEnd">; files: MapProposalReportFiles; parse: ParseMapProposalReport; context: { load(input: { run: MapProposalRunRecord; folder: string; report: MapProposalReport }): Promise<MapProposalReadContext | null> }; log: MapProposalLog; conclusion?: Pick<MapAutoConclusion, "attempt">; hostId: string; now: () => Date };
const SESSION_ATTACH_TIMEOUT_MS = 5 * 60 * 1000;

export class MapProposalReadStep implements TickStep {
  readonly name = "map_proposal_read";
  constructor(private readonly deps: ReadStepDeps) {}
  async run() {
    for (const run of await this.deps.runs.listActiveByHost(this.deps.hostId)) await this.process(run);
  }
  private async process(run: MapProposalRunRecord) {
    if (!run.sessionId) return this.failUnattached(run);
    const turn = await this.deps.sessions.sessionTurn(run.sessionId);
    if (!turn) return;
    if (turn.status === "launch_failed" || turn.status === "interrupted") return this.failFromTurn(run, turn);
    if (turn.status === "asking" || turn.pending || turn.status === "opening" || turn.status === "running" || turn.status === "unconfirmed" || (turn.status === "waiting" && !turn.lastTurnEndedAt)) return;
    const raw = await this.deps.files.read({ folder: turn.checkoutPath, runId: run.id });
    const outcome = mapProposalOutcome({ turn, report: raw, startedAt: run.createdAt, parse: this.deps.parse });
    if (!outcome || outcome.state === "failed") return outcome ? this.fail(run, outcome.reason) : undefined;
    const context = await this.deps.context.load({ run, folder: turn.checkoutPath, report: outcome.report });
    if (!context) return this.fail(run, "O contexto do mapa não está disponível para ler a proposta.", reportOperationCount(outcome.report));
    const result = await settleMapProposal({ runId: run.id, reconciliationId: run.reconciliationId, report: outcome.report, context: context.scope, previous: context.previous, dao: this.deps.runs });
    if (!result.saved) return;
    await this.complete(run, turn.checkoutPath, result);
    if (!result.missing) await this.concludeIfCarried(run, context.conclusion);
  }
  private async concludeIfCarried(run: MapProposalRunRecord, conclusion?: ConclusionContext) {
    if (!run.requestedBy || !conclusion || !waitsForNoClick(await conclusion.history(), conclusion.openLinkIds)) return;
    await this.deps.conclusion?.attempt({ reconciliation: conclusion.reconciliation, actorId: run.requestedBy });
  }
  private async failUnattached(run: MapProposalRunRecord) {
    if (this.deps.now().getTime() - run.createdAt.getTime() <= SESSION_ATTACH_TIMEOUT_MS) return;
    await this.fail(run, "Não foi possível abrir a sessão de proposta.");
  }
  private async failFromTurn(run: MapProposalRunRecord, turn: NonNullable<Awaited<ReturnType<ReviewCycleWorkerDao["sessionTurn"]>>>) {
    const outcome = mapProposalOutcome({ turn, report: null, startedAt: run.createdAt, parse: this.deps.parse });
    if (outcome?.state === "failed") await this.fail(run, outcome.reason);
  }
  private async fail(run: MapProposalRunRecord, reason: string, discarded = 0) {
    const changed = await this.deps.runs.finishRun({ id: run.id, state: "failed", reason, revision: run.revision });
    if (changed) this.deps.log.finished({ run, state: "failed", reason, at: this.deps.now(), accepted: 0, discarded });
  }
  private async complete(run: MapProposalRunRecord, folder: string, result: { kept: number; discarded: number; missing: boolean; reason: string | null }) {
    await this.deps.files.remove({ folder, runId: run.id });
    if (run.sessionId) await this.deps.controls.requestEnd(run.sessionId, this.deps.now());
    this.deps.log.finished({ run, state: result.missing ? "failed" : "ready", reason: result.reason, at: this.deps.now(), accepted: result.kept, discarded: result.discarded });
  }
}
