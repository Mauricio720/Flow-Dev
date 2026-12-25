import type { Module } from "../contract/module";
import type { UnitV2 } from "../contract/unit";

export function checkNumbers(module: Extract<Module, { type: "chart" }>, units: UnitV2[]) {
  const claims = new Map(units.map((unit) => [unit.id, unit]));
  const values = [...module.points, ...(module.total ? [module.total] : [])];
  return values.every((point) => point.unitIds.some((id) => (claims.get(id)?.evidence ?? []).some((evidence) => numericValues(evidence.excerpt).some((value) => value === point.value))));
}

function numericValues(text: string) {
  return [...text.matchAll(/\d+(?:[.,]\d+)*(?:%?)/gu)].flatMap((match) => parseCandidates(match[0] ?? ""));
}

function parseCandidates(value: string) {
  const clean = value.replace(/%$/u, "");
  const separators = [...clean.matchAll(/[.,]/gu)].map((match) => match.index ?? -1);
  if (!separators.length) return [Number(clean)];
  const last = separators.at(-1) ?? -1;
  const decimal = clean.length - last - 1;
  const hasBoth = clean.includes(".") && clean.includes(",");
  if (hasBoth) return [Number(clean.slice(0, last).replace(/[.,]/gu, "") + "." + clean.slice(last + 1))];
  if (decimal > 0 && decimal !== 3) return [Number(clean.slice(0, last).replace(/[.,]/gu, "") + "." + clean.slice(last + 1))];
  if (decimal === 3 && last > 0 && /^\d{1,3}(?:[.,]\d{3})+$/u.test(clean) && !clean.split(/[.,]/u)[0]?.startsWith("0")) return [Number(clean.replace(/[.,]/gu, ""))];
  return [Number(clean.slice(0, last) + "." + clean.slice(last + 1))];
}
