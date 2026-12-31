import type { Operation } from "./mapOperations";
import type { ReadReference } from "./mapReferences";
import type { MapConnection, MapEntity, MapSnapshot } from "./mapTypes";

export type PlannedChange = { kind: "entity" | "connection"; action: "created" | "updated" | "removed" | "restored"; id: string; ref?: string; before: MapEntity | MapConnection | null; after: MapEntity | MapConnection | null };
export type RefusedChange = { label: string; reason: string };
export type MapPlan = { changes: PlannedChange[]; removalTargets: string[]; restoreTargets: string[]; refused: RefusedChange[] };
export type PlanInput = { snapshot: MapSnapshot; references: ReadReference[]; operations: Operation[]; nestedLevels?: number; now?: Date };
export type PlanState = MapPlan & { input: PlanInput; entities: MapEntity[]; connections: MapConnection[]; refs: Map<string, ReadReference>; created: Map<string, string>; labels: Map<string, string> };

export function refuse(state: PlanState, label: string, reason: string) {
  state.refused.push({ label, reason });
}
