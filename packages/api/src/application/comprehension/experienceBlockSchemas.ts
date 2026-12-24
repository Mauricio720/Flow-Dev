import { z } from "zod";

const id = z.string().min(1).max(80);
const text = z.string().min(1).max(1200);
const unitIds = z.array(id).min(1).max(60);
const outcome = z.strictObject({ title: text, detail: text, unitIds });
const codeLine = z.strictObject({ text: z.string().max(600), note: z.string().max(600).nullable() });
const scenario = z.strictObject({ title: text, verdict: z.enum(["right", "wrong", "neutral"]), body: text, code: z.strictObject({ language: id, lines: z.array(codeLine).max(40) }).nullable(), unitIds });
const node = z.strictObject({ id, label: text, detail: text, inputs: z.array(text).max(20), outputs: z.array(text).max(20), unitIds });
const condition = z.strictObject({ id, label: text, options: z.array(z.strictObject({ id, label: text })).min(2).max(4) });
const rule = z.strictObject({ id, when: z.array(z.strictObject({ conditionId: id, optionId: id })).min(1).max(5), outcome, unitIds });
const common = { id, depth: z.enum(["overview", "functional", "technical"]), title: text, unitIds };

export const blockSchema = z.union([
  z.strictObject({ ...common, type: z.literal("text"), body: z.string().min(1).max(4000) }),
  z.strictObject({ ...common, type: z.literal("table"), columns: z.array(text).min(1).max(8), rows: z.array(z.array(z.string().max(600)).max(8)).max(30) }),
  z.strictObject({ ...common, type: z.literal("flow"), nodes: z.array(node).min(1).max(20), edges: z.array(z.strictObject({ from: id, to: id, label: z.string().max(300).nullable() })).max(40) }),
  z.strictObject({ ...common, type: z.literal("simulation"), conditions: z.array(condition).min(1).max(5), rules: z.array(rule).min(1).max(12), fallback: outcome }),
  z.strictObject({ ...common, type: z.literal("comparison"), scenarios: z.array(scenario).length(2) }),
  z.strictObject({ ...common, type: z.literal("illustration"), key: id, purpose: text, scene: text }),
]);
