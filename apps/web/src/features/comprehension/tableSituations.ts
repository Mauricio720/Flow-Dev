import type { UnitV2 } from "@flow-dev/api";
import type { ModuleOf } from "./moduleContract";
import type { UnitState } from "./moduleCopy";

type Row = ModuleOf<"table">["rows"][number];

export const stateUnitIds = (row: Row) => row.cells.flatMap((cell) => cell.stateUnitId ?? []);

export const rowStates = (row: Row, unitsById: Map<string, UnitV2>): UnitState[] => stateUnitIds(row).map((id) => unitsById.get(id)?.state ?? "unknown");

export function presentStates(rows: Row[], unitsById: Map<string, UnitV2>) {
  const states = [...new Set(rows.flatMap((row) => rowStates(row, unitsById)))];
  return states.some((state) => state !== "unknown") ? states : [];
}
