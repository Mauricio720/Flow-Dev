import { describe, expect, it } from "vitest";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import { batchRetryPrompt, caveatsPrompt, executeContinuation, executeInitialPrompt, reviewContinuation, reviewInitialPrompt } from "./reviewPrompts";
import { retryPrompt } from "./reviewRetryPrompt";

const FOLDER = "docs/specs/x";
const REPORT = "docs/specs/x/reviews/review-004.md";

function cycleAt(round: number, partial = false, basis: ReviewCycleRecord["basis"] = "tasks") {
  return { round, partial, tasksFolder: FOLDER, basis } as ReviewCycleRecord;
}

describe("retryPrompt", () => {
  it("repeats the QA execution message for the current round and verdict", () => {
    const reportPath = "docs/qa/reports/round.md";
    const qa = (round: number) => ({ ...cycleAt(round), kind: "qa" as const });
    expect(retryPrompt({ cycle: qa(1), role: "execute", reportPath, verdict: "rejected" })).toBe('Corrija os bugs abertos do relatório de QA docs/qa/reports/round.md, do maior impacto para o menor, com um teste de regressão por correção (falha antes, passa depois). Corrija cada bug em todas as telas e caminhos que o documento dele cita e confira pelos passos de reprodução dele que o resultado esperado aparece; não termine com um bug aberto sem dizer na sua resposta final por que ele não foi corrigido. Rode a suíte automatizada do projeto antes de terminar. Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave a linha "etapa: qa" em docs/specs/x/qa/etapa.md.');
    expect(retryPrompt({ cycle: qa(2), role: "execute", reportPath, verdict: "rejected" })).toBe('O QA reprovou de novo em docs/qa/reports/round.md. Corrija os bugs dele como antes e, ao terminar, grave "etapa: qa" em docs/specs/x/qa/etapa.md.');
    expect(retryPrompt({ cycle: qa(1), role: "execute", reportPath, verdict: "caveats" })).toBe('Corrija o que depende de código nas ressalvas do relatório de QA docs/qa/reports/round.md (os bugs abertos, conferidos pelos passos de reprodução de cada um), com um teste de regressão por correção, e rode a suíte automatizada do projeto. Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave "etapa: qa" em docs/specs/x/qa/etapa.md.');
  });
  it("repeats the review prompt of the round", () => {
    expect(retryPrompt({ cycle: cycleAt(1), role: "review", reportPath: null, verdict: null })).toBe(reviewInitialPrompt({ folder: FOLDER, partial: false }));
    expect(retryPrompt({ cycle: cycleAt(3, true), role: "review", reportPath: null, verdict: null })).toBe(reviewContinuation({ folder: FOLDER, partial: true }));
  });

  it("repeats the execution prompt of a rejected round", () => {
    expect(retryPrompt({ cycle: cycleAt(1), role: "execute", reportPath: REPORT, verdict: "rejected" })).toBe(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT }));
    expect(retryPrompt({ cycle: cycleAt(2), role: "execute", reportPath: REPORT, verdict: "rejected" })).toBe(executeContinuation({ folder: FOLDER, reportPath: REPORT }));
  });

  it("V-03b retries only the batch of the current correction turn", () => {
    expect(retryPrompt({ cycle: cycleAt(2), role: "execute", reportPath: REPORT, verdict: "rejected", batch: { number: 2, label: "backend" } })).toBe(batchRetryPrompt({ reportPath: REPORT, batchNumber: 2 }));
  });

  it("repeats the caveats message when the round ended with caveats", () => {
    expect(retryPrompt({ cycle: cycleAt(2), role: "execute", reportPath: REPORT, verdict: "caveats" })).toBe(caveatsPrompt({ folder: FOLDER, reportPath: REPORT }));
  });

  it("V-10d keeps the Issue basis and its mark on review retries and the criteria rule on execution retries", () => {
    expect(retryPrompt({ cycle: cycleAt(2, false, "issue"), role: "review", reportPath: null, verdict: null })).toBe(reviewContinuation({ folder: FOLDER, partial: false, basis: "issue" }));
    expect(retryPrompt({ cycle: cycleAt(2, false, "issue"), role: "review", reportPath: null, verdict: null })).toContain("Marque o relatório como \"sem critérios\".");
    expect(retryPrompt({ cycle: cycleAt(1, false, "criteria"), role: "execute", reportPath: REPORT, verdict: "rejected" })).toContain("Não altere os critérios.");
    expect(retryPrompt({ cycle: cycleAt(1, false, "criteria"), role: "execute", reportPath: REPORT, verdict: "caveats" })).toContain("Não altere os critérios.");
  });
});
