import { describe, expect, it } from "vitest";
import type { UnitV2 } from "../contract/unit";
import { normalizeState } from "./normalizeState";

const unit: UnitV2 = { id: "u1", role: null, statement: "Revisão concluída.", kind: "finding", force: null, conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "review.md", excerpt: "Severidade Alta; revisão aprovada." }], severity: "Alta", state: "passed" };

describe("normalizeState", () => {
  it("MC V-02a keeps severity and state only when explicit evidence supports them", () => {
    expect(normalizeState(unit, true)).toMatchObject({ severity: "Alta", state: "passed" });
    expect(normalizeState({ ...unit, kind: "requirement", severity: "Crítica", state: "failed" }, true)).toMatchObject({ severity: null, state: "unknown" });
    expect(normalizeState({ ...unit, basis: "inference" }, true)).toMatchObject({ severity: null, state: "unknown" });
  });

  it("MC V-02b reports status as unknown for requirements and criteria that have no source state", () => {
    expect(normalizeState({ ...unit, kind: "requirement", severity: null, state: null }, true).state).toBe("unknown");
  });

  it("MC V-02c removes severity and status for profiles that do not report state", () => {
    expect(normalizeState(unit, false)).toMatchObject({ severity: null, state: null });
  });

  it("MC V-02a does not accept severity inside another word or a negated status", () => {
    expect(normalizeState({ ...unit, evidence: [{ path: "review.md", excerpt: "Falta teste. O caso não passou." }] }, true)).toMatchObject({ severity: null, state: "unknown" });
  });

  it.each([
    ["| CH-1 | Money Tour | Pass |", "passed"],
    ["EXEC-ended-mid-review → fail", "failed"],
    ["| reviewer-model-left-catalog | Skipped |", "not_run"],
    ["Os 12 achados anteriores passaram.", "passed"],
  ] as const)("recognizes the status written in %s", (excerpt, state) => {
    expect(normalizeState({ ...unit, severity: null, state, evidence: [{ path: "qa.md", excerpt }] }, true).state).toBe(state);
  });

  it.each([
    ["O caso detecta o defeito.", "done"],
    ["Informe a password.", "passed"],
    ["Cada passo foi descrito.", "passed"],
  ] as const)("does not read a status inside another word in %s", (excerpt, state) => {
    expect(normalizeState({ ...unit, severity: null, state, evidence: [{ path: "qa.md", excerpt }] }, true).state).toBe("unknown");
  });

  it.each([
    ["não foi aprovado", "passed"], ["did not pass", "passed"], ["não está concluído", "done"],
    ["Não concluído", "done"], ["not done", "done"], ["não falhou", "failed"], ["não está planejado", "planned"],
    ["didn't pass", "passed"], ["didn’t pass", "passed"], ["doesn't pass", "passed"],
    ["nenhum passou", "passed"], ["nenhum dos testes passou", "passed"], ["nenhuma passou", "passed"],
  ] as const)("does not accept negated status %s", (excerpt, state) => {
    expect(normalizeState({ ...unit, severity: null, state, evidence: [{ path: "qa.md", excerpt }] }, true).state).toBe("unknown");
  });

  it("does not let a negation on one evidence line cancel a positive status on the next", () => {
    expect(normalizeState({ ...unit, evidence: [{ path: "qa.md", excerpt: "Não rodou\nPassou" }] }, true).state).toBe("passed");
    expect(normalizeState({ ...unit, evidence: [{ path: "qa.md", excerpt: "Não rodou" }, { path: "qa.md", excerpt: "Passou" }] }, true).state).toBe("passed");
    expect(normalizeState({ ...unit, evidence: [{ path: "qa.md", excerpt: "Não passou" }] }, true).state).toBe("unknown");
  });

  it("keeps a later positive status and recognizes not_run", () => {
    expect(normalizeState({ ...unit, evidence: [{ path: "qa.md", excerpt: "Passou. O outro não passou." }] }, true).state).toBe("passed");
    expect(normalizeState({ ...unit, state: "not_run", evidence: [{ path: "qa.md", excerpt: "não rodou" }] }, true).state).toBe("not_run");
  });
});
