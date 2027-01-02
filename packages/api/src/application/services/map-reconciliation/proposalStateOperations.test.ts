import { describe, expect, it } from "vitest";
import type { Operation } from "../../application-map/mapOperations";
import type { EntityState } from "../../application-map/mapTypes";
import { scopeProposals } from "./proposalScope";
import { connection, report, world } from "./proposalScopeFixtures";
import { applyProposalState } from "./proposalStateOperations";

type Case = { state: EntityState; files: string[]; operations: Operation[]; outcome?: "created" | "changed" | "removed" | "unchanged" };

const real = { path: "real.ts", symbol: null };
const missing = { path: "missing.ts", symbol: null };
const update = (set: Extract<Operation, { op: "update_entity" }>["set"]): Operation => ({ op: "update_entity", target: "t1", set, clear: [] });

function settle(input: Case) {
  const entities = world.snapshot.entities.map((entity) => entity.id === "entity-1" ? { ...entity, state: input.state, codeRefs: input.files.map((path) => ({ path, symbol: null })) } : entity);
  const context = { ...world, snapshot: { ...world.snapshot, entities }, existingFiles: ["real.ts", "new.ts"] };
  const base = report({ t1: input.operations });
  const scoped = scopeProposals({ ...context, report: { ...base, targets: base.targets.map((target) => ({ ...target, outcome: input.outcome ?? "changed" })) } });
  const [proposal] = scoped.proposals;
  return { outcome: proposal?.outcome, refused: scoped.hollowLinkIds, notes: scoped.notes, operations: proposal ? applyProposalState(proposal, context) : [] };
}

const apply = (input: Case) => settle(input).operations;

describe("applyProposalState", () => {
  it("overrides the agent state and removes stale files when codeRefs comes as null", () => {
    expect(apply({ state: "planned", files: ["missing.ts"], operations: [update({ state: "identified", codeRefs: null })] })).toEqual([update({ state: "inferred", codeRefs: [] })]);
    expect(apply({ state: "planned", files: ["real.ts", "missing.ts"], operations: [update({ technology: "Go" })] })).toEqual([update({ technology: "Go", state: "identified", codeRefs: [real] })]);
  });
  it("does not let a later change restore the files the proposal replaced", () => {
    const operations = apply({ state: "identified", files: ["real.ts", "missing.ts"], operations: [update({ codeRefs: [{ path: "new.ts", symbol: null }] }), update({ technology: "Go" })] });
    expect(operations[1]).toEqual(update({ technology: "Go", state: "identified" }));
  });
  it("updates the linked entity instead of creating a second one", () => {
    const created: Operation = { op: "create_entity", ref: "t1", parent: null, fields: { type: "backend", name: "API", technology: "Go", responsibility: null, state: "planned", codeRefs: [real, missing] } };
    expect(apply({ state: "planned", files: [], outcome: "created", operations: [created] })).toEqual([update({ type: "backend", name: "API", technology: "Go", responsibility: null, codeRefs: [real], state: "identified" })]);
  });
  it("marks a target reported as created without operations", () => {
    expect(apply({ state: "planned", files: ["real.ts"], outcome: "created", operations: [] })).toEqual([update({ state: "identified" })]);
    expect(apply({ state: "planned", files: [], outcome: "created", operations: [] })).toEqual([update({ state: "inferred" })]);
  });
  it("keeps an unbuilt planned entity planned and leaves unchanged ones alone", () => {
    expect(apply({ state: "planned", files: [], outcome: "unchanged", operations: [update({ state: "identified" })] })).toEqual([]);
    expect(apply({ state: "planned", files: ["real.ts"], outcome: "unchanged", operations: [] })).toEqual([]);
    expect(apply({ state: "identified", files: ["missing.ts"], outcome: "unchanged", operations: [] })).toEqual([]);
  });
});

describe("proposal result matching its operations", () => {
  const entity = { state: "identified" as const, files: ["real.ts"], outcome: "unchanged" as const };
  const planned = { state: "planned" as const, files: [], outcome: "unchanged" as const };
  const echo: Operation = { op: "create_entity", ref: "t1", parent: null, fields: { type: "backend", name: "API", technology: null, responsibility: null, state: null, codeRefs: [real] } };
  it("calls an unchanged report with a real change changed", () => {
    expect(settle({ ...entity, operations: [update({ technology: "Go" })] })).toMatchObject({ outcome: "changed", operations: [update({ technology: "Go", state: "identified" })] });
    expect(settle({ ...entity, operations: [{ op: "remove", target: "t1" }] })).toMatchObject({ outcome: "removed", operations: [{ op: "remove", target: "t1" }] });
    expect(settle({ ...entity, operations: [update({ codeRefs: [real, missing] }), update({ name: "Nova" })] })).toMatchObject({ outcome: "changed" });
  });
  it("keeps an unchanged report that repeats the current values unchanged", () => {
    for (const operations of [[], [update({ name: "API", technology: null })], [update({ codeRefs: [real, missing] })], [echo]]) expect(settle({ ...entity, operations })).toMatchObject({ outcome: "unchanged", operations: [], notes: [] });
    expect(settle({ ...entity, files: ["missing.ts"], operations: [update({ name: "API" })] })).toMatchObject({ outcome: "unchanged", operations: [] });
  });
  it("turns what is proposed for an unbuilt planned entity into a note", () => {
    const result = settle({ ...planned, operations: [update({ technology: "Go" }), connection("t1", "e3")] });
    expect(result).toMatchObject({ outcome: "unchanged", operations: [] });
    expect(result.notes).toEqual(['alterar "API" (tecnologia)', 'criar a conexão "API → Fila"'].map((change) => `"API" continua planejada e não foi construída. Proposta não aplicada: ${change}.`));
    expect(settle({ ...planned, outcome: "changed", operations: [] })).toMatchObject({ outcome: "unchanged", operations: [], notes: [] });
    expect(settle({ ...planned, operations: [update({ state: "planned", name: "API" })] })).toMatchObject({ operations: [], notes: [] });
  });
  it("still applies what was built for a planned entity", () => {
    expect(settle({ ...planned, outcome: "changed", operations: [update({ technology: "Go" })] })).toMatchObject({ outcome: "changed", operations: [update({ technology: "Go", state: "inferred" })] });
    expect(settle({ ...planned, outcome: "created", operations: [] })).toMatchObject({ outcome: "created", operations: [update({ state: "inferred" })] });
  });
  it("takes the removal from the operations, whatever the agent reports", () => {
    const removal: Operation = { op: "remove", target: "t1" };
    for (const outcome of ["removed", "changed", "created", "unchanged"] as const) expect(settle({ ...entity, outcome, operations: [removal] })).toMatchObject({ outcome: "removed", operations: [removal] });
    expect(settle({ ...planned, outcome: "changed", operations: [removal] })).toMatchObject({ outcome: "removed", operations: [removal] });
  });
  it("refuses a removal that does not remove the target", () => {
    const note = 'A proposta informou a remoção de "API" sem a operação que remove o alvo. Ela não foi aceita.';
    for (const base of [entity, planned]) for (const operations of [[], [update({ technology: "Go" })]]) expect(settle({ ...base, outcome: "removed", operations })).toEqual({ outcome: undefined, refused: ["link-1"], notes: [note], operations: [] });
  });
  it("calls a change or creation without effect unchanged", () => {
    for (const outcome of ["changed", "created"] as const) for (const operations of [[], [update({ name: "API" })], [update({ codeRefs: [real] })]]) expect(settle({ ...entity, outcome, operations })).toMatchObject({ outcome: "unchanged", operations: [] });
    expect(settle({ ...entity, outcome: "created", operations: [update({ technology: "Go" })] })).toMatchObject({ outcome: "created" });
    expect(settle({ ...entity, files: ["missing.ts"], outcome: "changed", operations: [update({ name: "API" })] })).toMatchObject({ outcome: "changed", operations: [update({ name: "API", state: "inferred", codeRefs: [] })] });
  });
});
