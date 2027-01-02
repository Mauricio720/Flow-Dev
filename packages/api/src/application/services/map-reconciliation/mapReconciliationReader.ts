import type { MapReconciliationDao, MapReconciliationRead } from "../../database/dao/mapReconciliationDao";
import { reconciliationSituation } from "./reconciliationRules";
import type { MapReconciliationSituation } from "./reconciliationTypes";

export type MapRequirement = { required: boolean; linkIds: string[] };
type Scope = { taskId: string; projectId: string };
export type MapSituationSource = { situation(input: Scope): Promise<MapReconciliationSituation> };

const NOT_REQUIRED: MapReconciliationSituation = { state: "not_required", pendingTargets: 0 };

export class MapReconciliationReader {
  constructor(private readonly reconciliations: Pick<MapReconciliationDao, "read">, private readonly requirement: (input: Scope) => Promise<MapRequirement>) {}
  async situation(input: Scope & { codeTree: string }): Promise<MapReconciliationSituation> {
    const need = await this.requirement(input);
    if (!need.required) return NOT_REQUIRED;
    return situationOf(need.linkIds, await this.reconciliations.read(input));
  }
}

function situationOf(linkIds: string[], record: MapReconciliationRead | null): MapReconciliationSituation {
  const proposals = record?.proposals.filter((proposal) => linkIds.includes(proposal.linkId)) ?? [];
  const missing = proposals.length < linkIds.length;
  const runState = record?.run?.state;
  const unproposed = missing || proposals.some((proposal) => proposal.outcome === null && proposal.decision === null);
  const failedRun = unproposed && runState === "failed";
  const activeRun = runState === "queued" || runState === "generating" || (missing && !failedRun);
  const situation = reconciliationSituation({ required: true, concluded: record?.reconciliation.state === "concluded" && !missing, activeRun, failedRun, targetCount: linkIds.length, decidedCount: proposals.filter((proposal) => proposal.decision !== null).length });
  return situation.state === "failed" ? { ...situation, reason: record?.run?.reason ?? null } : situation;
}
