import { describe, expect, it } from "vitest";
import { DECIDED_AT, blockedReview, executionReviewOf, roundOf } from "@/test/executionReview";
import { blockedReasonsOf, executionReviewHeadline, executionReviewLimitNote, executionReviewNote, isExecutionReviewFinal, withExecutionReviewAttention } from "./executionReviewModel";
import type { StageTab } from "./stageTabs";

const tab = (id: string, state: StageTab["state"]) => ({ id, label: id, state, panel: null, bar: { headline: id } }) as StageTab;

describe("executionReviewModel", () => {
  it("writes the headline of each state", () => {
    expect(executionReviewHeadline(executionReviewOf({ state: "implementing", rounds: [] }))).toBe("Revisão da execução · Implementando");
    expect(executionReviewHeadline(executionReviewOf({ state: "reviewing", rounds: [roundOf(1, { verdict: "pending" })] }))).toBe("Revisão da execução · rodada 2 · Revisando");
    expect(executionReviewHeadline(executionReviewOf())).toBe("Revisão da execução · rodada 1 · Aprovada · 4 de 4 critérios cumpridos");
    expect(executionReviewHeadline(blockedReview())).toBe("Revisão da execução · rodada 2 · Bloqueada");
  });

  it("V-12p says the round limit was reached only when the reading carries it", () => {
    expect(executionReviewLimitNote({ ...blockedReview(), roundLimit: 3 })).toBe("Limite de 3 rodadas atingido");
    expect(executionReviewLimitNote({ ...blockedReview(), roundLimit: 1 })).toBe("Limite de 1 rodada atingido");
    expect(executionReviewLimitNote(blockedReview())).toBeNull();
  });

  it("only lists blocked reasons of a blocked last round", () => {
    expect(blockedReasonsOf(blockedReview())).toEqual([{ id: "CA-04", reason: "o ambiente não tem a variável SMTP_HOST" }]);
    expect(blockedReasonsOf(executionReviewOf())).toEqual([]);
  });

  it("notes who decided and when", () => {
    expect(executionReviewNote(executionReviewOf({ state: "accepted", decision: { kind: "accepted", by: "Ana", at: DECIDED_AT } }))).toBe("Pendências aceitas por Ana em 16/12 14:05");
    expect(executionReviewNote(executionReviewOf({ state: "fixing", decision: { kind: "guided", by: "Ana", at: DECIDED_AT } }))).toBe("Orientação enviada por Ana em 16/12 14:05");
    expect(executionReviewNote(executionReviewOf())).toBeNull();
  });

  it("finishes only when approved or accepted", () => {
    expect(["implementing", "reviewing", "fixing", "blocked"].some((state) => isExecutionReviewFinal(state as never))).toBe(false);
    expect(isExecutionReviewFinal("approved") && isExecutionReviewFinal("accepted")).toBe(true);
  });

  it("marks only the planning tab as waiting for you when blocked", () => {
    const tabs = [tab("planning", "done"), tab("qa", "pending")];
    expect(withExecutionReviewAttention(blockedReview(), tabs).map((item) => item.state)).toEqual(["yours", "pending"]);
    expect(withExecutionReviewAttention(executionReviewOf(), tabs)).toBe(tabs);
    expect(withExecutionReviewAttention(null, tabs)).toBe(tabs);
  });
});
