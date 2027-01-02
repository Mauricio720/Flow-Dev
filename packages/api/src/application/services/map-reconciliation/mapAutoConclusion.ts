import type { MapReconciliationDao, MapReconciliationRecord } from "../../database/dao/mapReconciliationDao";
import type { MapReconciliationLog } from "./mapReconciliationLog";

export type AutoConclusionTarget = { reconciliation: Pick<MapReconciliationRecord, "id" | "taskId" | "projectId" | "codeTree" | "version">; actorId: string };
type Deps = { reconciliations: Pick<MapReconciliationDao, "conclude">; currentCode: (input: { taskId: string; projectId: string }) => Promise<string | null>; log: MapReconciliationLog; now: () => Date };

const LEFT_FOR_THE_OPERATOR = ["map_reconciliation_incomplete", "map_proposal_outdated"];

export class MapAutoConclusion {
  constructor(private readonly deps: Deps) {}
  async attempt({ reconciliation, actorId }: AutoConclusionTarget) {
    const { id, taskId, projectId, codeTree, version } = reconciliation;
    if (await this.deps.currentCode({ taskId, projectId }) !== codeTree) return;
    try {
      const result = await this.deps.reconciliations.conclude({ taskId, projectId, reconciliationId: id, version, actorId, currentCodeTree: codeTree, at: this.deps.now() });
      this.deps.log.concluded({ taskId, actorId, result });
    } catch (error) {
      if (!isLeftForTheOperator(error)) throw error;
    }
  }
}

function isLeftForTheOperator(error: unknown) {
  return error instanceof Error && "code" in error && LEFT_FOR_THE_OPERATOR.includes(String(error.code));
}
