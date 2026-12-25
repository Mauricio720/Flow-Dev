import type { Module } from "../contract/module";
import type { Section } from "../contract/content";
import { moduleSchema } from "../contract/module";
import { sectionSchema } from "../contract/content";
import { LIMITS } from "../contract/limits";

export type DiscardedShape = { module: unknown; reason: "shape" | "unknown_unit" };
type ShapeContext = { discarded: DiscardedShape[]; ids: Set<string>; moduleCount: number };

export function checkShape(value: unknown) {
  if (!Array.isArray(value)) return { sections: [] as Section[], discarded: [] as DiscardedShape[], validContainer: false };
  const sections: Section[] = [];
  const context: ShapeContext = { discarded: [], ids: new Set(), moduleCount: 0 };
  for (const rawSection of value.slice(0, LIMITS.sections)) {
    const section = readSection(rawSection, context);
    if (section) sections.push(section);
  }
  for (const rawSection of value.slice(LIMITS.sections)) {
    const modules = asRecord(rawSection).modules;
    for (const rawModule of Array.isArray(modules) ? modules : []) context.discarded.push({ module: rawModule, reason: "shape" });
  }
  return { sections, discarded: context.discarded, validContainer: true };
}

function readSection(value: unknown, context: ShapeContext): Section | null {
  const rawModules = asRecord(value).modules;
  const parsedSection = sectionSchema.safeParse({ ...asRecord(value), modules: [] });
  if (!parsedSection.success || !Array.isArray(rawModules)) {
    for (const module of Array.isArray(rawModules) ? rawModules : []) context.discarded.push({ module, reason: "shape" });
    return null;
  }
  const modules: Module[] = [];
  for (const module of rawModules) appendModule(module, modules, context);
  return { ...parsedSection.data, modules };
}

function appendModule(value: unknown, modules: Module[], context: ShapeContext) {
  if (context.moduleCount >= LIMITS.modules || modules.length >= LIMITS.modulesPerSection) return discard(context, value, "shape");
  const rawUnitIds = asRecord(value).unitIds;
  if (Array.isArray(rawUnitIds) && rawUnitIds.length === 0) return discard(context, value, "unknown_unit");
  const parsed = moduleSchema.safeParse(value);
  if (!parsed.success || context.ids.has(parsed.data.id)) return discard(context, value, "shape");
  if (!parsed.data.unitIds.length) return discard(context, value, "unknown_unit");
  context.ids.add(parsed.data.id);
  modules.push(parsed.data);
  context.moduleCount += 1;
}

function discard(context: ShapeContext, module: unknown, reason: DiscardedShape["reason"]) {
  context.discarded.push({ module, reason });
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
