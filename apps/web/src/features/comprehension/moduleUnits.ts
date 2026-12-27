import type { ExperienceContentV2 } from "@flow-dev/api";

const LIST_KEYS = new Set(["unitIds", "criteriaUnitIds"]);
const SINGLE_KEYS = new Set(["stateUnitId", "mainUnitId"]);

function collect(value: unknown, key = ""): string[] {
  if (Array.isArray(value)) return LIST_KEYS.has(key) ? (value as string[]) : value.flatMap((item) => collect(item));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([childKey, child]) => collect(child, childKey));
  return SINGLE_KEYS.has(key) && typeof value === "string" ? [value] : [];
}

export function citedUnitIds(content: ExperienceContentV2) {
  const opening = content.sections[0]?.opening ? content.plan?.typicalMistake : null;
  return new Set([...collect(content.sections.map((section) => section.modules)), ...collect([content.goal, content.steps]), ...(opening?.unitIds ?? [])]);
}
