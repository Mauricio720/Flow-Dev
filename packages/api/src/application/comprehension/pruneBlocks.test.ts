import { describe, expect, it } from "vitest";
import type { Block, Unit } from "./experienceContent";
import { pruneBlocks } from "./pruneBlocks";

const unit = (id: string): Unit => ({ id, role: null, statement: id, kind: "rule", force: null, conditions: [], exceptions: [], basis: "hypothetical", evidence: [] });

describe("pruneBlocks", () => {
  it("keeps only the first two illustrations", () => {
    const illustrations: Block[] = ["first", "second", "third"].map((key) => ({ id: key, depth: "overview", title: key, unitIds: ["a"], type: "illustration", key, purpose: "Explain", scene: key }));
    expect(pruneBlocks(illustrations, [unit("a")]).map((block) => block.id)).toEqual(["first", "second"]);
  });

  it("removes flow nodes without units and incident edges, retaining partially supported nodes", () => {
    const flow: Block = { id: "flow", depth: "functional", title: "Flow", unitIds: ["a", "b"], type: "flow", nodes: [{ id: "n1", label: "One", detail: "One", inputs: [], outputs: [], unitIds: ["gone"] }, { id: "n2", label: "Two", detail: "Two", inputs: [], outputs: [], unitIds: ["a", "b"] }], edges: [{ from: "n1", to: "n2", label: null }] };
    expect(pruneBlocks([flow], [unit("a")])).toEqual([{ ...flow, unitIds: ["a"], nodes: [{ ...flow.nodes[1], unitIds: ["a"] }], edges: [] }]);
  });

  it("removes broken comparisons, simulations, and text without supported units", () => {
    const comparison: Block = { id: "compare", depth: "overview", title: "Compare", unitIds: ["a"], type: "comparison", scenarios: [{ title: "A", verdict: "right", body: "A", code: null, unitIds: ["a"] }, { title: "B", verdict: "wrong", body: "B", code: null, unitIds: ["gone"] }] };
    const simulation: Block = { id: "simulation", depth: "overview", title: "Sim", unitIds: ["a"], type: "simulation", conditions: [{ id: "c", label: "C", options: [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] }], rules: [{ id: "r", when: [{ conditionId: "c", optionId: "yes" }], outcome: { title: "R", detail: "R", unitIds: ["a"] }, unitIds: ["gone"] }], fallback: { title: "F", detail: "F", unitIds: ["a"] } };
    const text: Block = { id: "text", depth: "overview", title: "Text", unitIds: ["gone"], type: "text", body: "Body" };
    expect(pruneBlocks([comparison, simulation, text], [unit("a")])).toEqual([]);
  });

  it("drops a rule with no units and preserves remaining rule order", () => {
    const block: Block = { id: "simulation", depth: "overview", title: "Sim", unitIds: ["a", "b"], type: "simulation", conditions: [{ id: "c", label: "C", options: [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] }], rules: [{ id: "first", when: [{ conditionId: "c", optionId: "yes" }], outcome: { title: "A", detail: "A", unitIds: ["a"] }, unitIds: ["gone"] }, { id: "second", when: [{ conditionId: "c", optionId: "no" }], outcome: { title: "B", detail: "B", unitIds: ["b"] }, unitIds: ["b"] }], fallback: { title: "F", detail: "F", unitIds: ["b"] } };
    const result = pruneBlocks([block], [unit("b")]);
    const pruned = result[0];
    expect(pruned?.type === "simulation" ? pruned.rules.map((rule) => rule.id) : []).toEqual(["second"]);
  });

  it("removes simulations when one rule names a missing condition or option", () => {
    const base: Block = { id: "simulation", depth: "overview", title: "Sim", unitIds: ["a"], type: "simulation", conditions: [{ id: "c", label: "C", options: [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] }], rules: [{ id: "r", when: [{ conditionId: "c", optionId: "yes" }], outcome: { title: "R", detail: "R", unitIds: ["a"] }, unitIds: ["a"] }], fallback: { title: "F", detail: "F", unitIds: ["a"] } };
    const validRule = { ...base.rules[0]!, id: "valid", when: [{ conditionId: "c", optionId: "no" }] };
    const missingCondition = { ...base, rules: [validRule, { ...base.rules[0]!, id: "invalid", when: [{ conditionId: "missing", optionId: "yes" }] }] };
    const missingOption = { ...base, rules: [validRule, { ...base.rules[0]!, id: "invalid", when: [{ conditionId: "c", optionId: "missing" }] }] };
    expect(pruneBlocks([missingCondition], [unit("a")])).toEqual([]);
    expect(pruneBlocks([missingOption], [unit("a")])).toEqual([]);
  });

  it("removes a simulation when its fallback loses every supporting unit", () => {
    const simulation: Block = { id: "simulation", depth: "overview", title: "Sim", unitIds: ["a"], type: "simulation", conditions: [{ id: "c", label: "C", options: [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] }], rules: [{ id: "r", when: [{ conditionId: "c", optionId: "yes" }], outcome: { title: "R", detail: "R", unitIds: ["a"] }, unitIds: ["a"] }], fallback: { title: "F", detail: "F", unitIds: ["gone"] } };
    expect(pruneBlocks([simulation], [unit("a")])).toEqual([]);
  });
});
