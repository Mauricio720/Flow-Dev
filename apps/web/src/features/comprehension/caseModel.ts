import type { UnitV2 } from "@flow-dev/api";
import type { ModuleOf } from "./moduleContract";
import type { UnitState } from "./moduleCopy";

export type CaseItem = ModuleOf<"cases">["items"][number];
export type CaseEntry = { item: CaseItem; severity: string | null; state: UnitState };
export type CaseFilter = { severity: string; state: string };

export function caseEntries(items: CaseItem[], unitsById: Map<string, UnitV2>): CaseEntry[] {
  return items.map((item) => {
    const unit = unitsById.get(item.mainUnitId);
    return { item, severity: unit?.severity ?? null, state: unit?.state ?? "unknown" };
  });
}

export function caseOptions(entries: CaseEntry[]) {
  const severities = [...new Set(entries.flatMap((entry) => entry.severity ?? []))];
  const states = [...new Set(entries.map((entry) => entry.state))];
  return { severities, states: states.some((state) => state !== "unknown") ? states : [] };
}

export const filterCases = (entries: CaseEntry[], filter: CaseFilter) => entries.filter((entry) => (!filter.severity || entry.severity === filter.severity) && (!filter.state || entry.state === filter.state));
