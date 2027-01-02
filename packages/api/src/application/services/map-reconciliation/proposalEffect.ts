import { planMapChanges } from "../../application-map/planMapChanges";
import type { Operation } from "../../application-map/mapOperations";
import type { ReadReference } from "../../application-map/mapReferences";
import type { MapSnapshot } from "../../application-map/mapTypes";

type EffectInput = { operations: Operation[]; references: ReadReference[]; snapshot: MapSnapshot };

export function leavesMapUntouched(input: EffectInput) {
  const plan = planMapChanges(input);
  return !plan.changes.length && !plan.removalTargets.length && !plan.refused.length;
}
