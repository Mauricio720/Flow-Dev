import type { SessionLog } from "../terminal/sessionLog";
import type { MapReconciliationConclusion } from "../../database/dao/mapReconciliationDao";

export class MapReconciliationLog {
  constructor(private readonly log: SessionLog) {}
  concluded(input: { taskId: string; actorId: string; result: MapReconciliationConclusion }) {
    const { revisionFrom, revisionTo, applied, removed, decisions, alreadyConcluded } = input.result;
    this.log.info("map_reconciliation.concluded", { taskId: input.taskId, actorId: input.actorId, revisionFrom, revisionTo, applied, removed, decisionsAccepted: decisions.accepted, decisionsRejected: decisions.rejected, decisionsUnchanged: decisions.unchanged, alreadyConcluded });
  }
}
