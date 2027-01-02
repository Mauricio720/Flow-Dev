import type { SessionLog } from "../terminal/sessionLog";
import type { MapProposalRunRecord } from "../../database/dao/mapReconciliationDao";

export class MapProposalLog {
  constructor(private readonly log: SessionLog) {}
  finished(input: { run: MapProposalRunRecord; state: "ready" | "failed"; reason: string | null; at: Date; accepted: number; discarded: number }) {
    this.log.info("map_proposal.finished", { runId: input.run.id, reconciliationId: input.run.reconciliationId, state: input.state, durationMs: Math.max(0, input.at.getTime() - input.run.createdAt.getTime()), acceptedOperations: input.accepted, discardedOperations: input.discarded, reason: input.reason });
  }
}
