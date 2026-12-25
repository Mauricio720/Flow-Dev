import type { Module } from "../contract/module";

const UNIT_ID_KEYS = new Set(["unitIds", "criteriaUnitIds"]);
const SINGLE_UNIT_KEYS = new Set(["stateUnitId", "mainUnitId"]);

export function moduleUnitIds(module: Module): string[] {
  return collect(module);
}

function collect(value: unknown, key = ""): string[] {
  if (Array.isArray(value)) return UNIT_ID_KEYS.has(key) ? value.filter((item): item is string => typeof item === "string") : value.flatMap((item) => collect(item));
  if (!value || typeof value !== "object") return SINGLE_UNIT_KEYS.has(key) && typeof value === "string" ? [value] : [];
  return Object.entries(value).flatMap(([childKey, child]) => collect(child, childKey));
}
