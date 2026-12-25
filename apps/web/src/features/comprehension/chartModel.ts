import type { UnitV2 } from "@flow-dev/api";
import type { ModuleOf } from "./moduleContract";
import { unitsOf } from "./unitLookup";

type Chart = ModuleOf<"chart">;

export const formatValue = (value: number, unit: string) => `${value.toLocaleString("pt-BR")} ${unit}`;

export function chartShare(chart: Chart, value: number) {
  const sum = chart.points.reduce((total, point) => total + Math.max(point.value, 0), 0);
  const scale = chart.form === "proportion" ? chart.total?.value ?? sum : Math.max(...chart.points.map((point) => point.value), 0);
  return scale > 0 ? Math.min(Math.max(value / scale, 0), 1) * 100 : 0;
}

export function originOf(unitsById: Map<string, UnitV2>, unitIds: string[]) {
  return [...new Set(unitsOf(unitsById, unitIds).flatMap((unit) => unit.evidence.map((evidence) => evidence.path)))];
}
