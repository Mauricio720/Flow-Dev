import { describe, expect, it } from "vitest";
import { fixRequestPrompt } from "../execution-review/executionReviewPrompts";
import { batchCaveatsPrompt, batchContinuePrompt, batchRetryPrompt, batchStartPrompt, caveatsPrompt, executeContinuation, executeInitialPrompt, reviewContinuation, reviewInitialPrompt } from "../review/reviewPrompts";
import { qaCaveatsPrompt, qaExecutionContinuationPrompt, qaExecutionInitialPrompt, qaExecutionPrompt, qaPlanningPrompt, qaRetestPrompt } from "../review/cycleProfiles/qaPrompts";
import { criteriaApprovedMessage, directWithCriteriaInstruction } from "./directPromptCopy";
import { E2E_ECONOMY_RULE, FEATURE_TESTS_RULE, TASKS_WITHOUT_FULL_SUITE_RULE } from "./featureTestsRule";
import { buildExecutionPrompt, buildGenerationPrompt } from "./taskPlanPrompts";
import { ROUTE_SWITCH_CONFIRMED_MESSAGE } from "./terminalPromptCopy";

const FOLDER = "docs/specs/login";
const REPORT = `${FOLDER}/reviews/review-001.md`;
const DATE = new Date("2026-11-29T12:00:00Z");

describe("feature tests rule", () => {
  it("V-01h puts the rule exactly once in every pre-regression prompt in section 15", () => {
    const prompts = [
      buildGenerationPrompt(`${FOLDER}/spec.md`),
      buildExecutionPrompt({ folder: FOLDER, taskPaths: [`${FOLDER}/task_01.md`] }),
      directWithCriteriaInstruction(`${FOLDER}/criterios.md`),
      criteriaApprovedMessage(`${FOLDER}/criterios.md`),
      ROUTE_SWITCH_CONFIRMED_MESSAGE,
      reviewInitialPrompt({ folder: FOLDER, partial: false }),
      reviewContinuation({ folder: FOLDER, partial: false, basis: "issue" }),
      reviewInitialPrompt({ folder: FOLDER, partial: false, basis: "criteria" }),
      fixRequestPrompt({ round: 1, reportPath: REPORT }),
      fixRequestPrompt({ round: 1, reportPath: REPORT, guidance: "Confira o teste." }),
      executeInitialPrompt({ folder: FOLDER, reportPath: REPORT }),
      executeContinuation({ folder: FOLDER, reportPath: REPORT }),
      caveatsPrompt({ folder: FOLDER, reportPath: REPORT }),
      batchStartPrompt({ reportPath: REPORT, batchNumber: 1 }),
      batchContinuePrompt({ reportPath: REPORT, batchNumber: 1 }),
      batchCaveatsPrompt({ reportPath: REPORT, batchNumber: 1 }),
      batchRetryPrompt({ reportPath: REPORT, batchNumber: 1 }),
      qaPlanningPrompt({ folder: FOLDER }),
      qaExecutionPrompt({ folder: FOLDER, round: 1, date: DATE }),
      qaRetestPrompt({ folder: FOLDER, reportPath: "docs/qa/reports/2026-11-28-login-rodada-1.md", round: 2, date: DATE }),
      qaExecutionInitialPrompt({ folder: FOLDER, reportPath: "docs/qa/reports/2026-11-28-login-rodada-1.md" }),
      qaExecutionContinuationPrompt({ folder: FOLDER, reportPath: "docs/qa/reports/2026-11-28-login-rodada-1.md" }),
      qaCaveatsPrompt({ folder: FOLDER, reportPath: "docs/qa/reports/2026-11-28-login-rodada-1.md" }),
    ];
    for (const prompt of prompts) expect(prompt.split(FEATURE_TESTS_RULE)).toHaveLength(2);
  });

  it("asks every stage to leave e2e to the end, run them together and not repeat what already passed", () => {
    expect(FEATURE_TESTS_RULE).toContain(E2E_ECONOMY_RULE);
    for (const limit of ["deixe-os para o fim", "em um só comando", "já passou nesta sessão", "rode só ele mais uma vez, sozinho", "mantém a classificação"]) expect(E2E_ECONOMY_RULE).toContain(limit);
  });

  it("V-01a and V-01b keep the precedence and task decomposition clauses", () => {
    expect(FEATURE_TESTS_RULE).toContain("prevalece sobre instruções do projeto, da spec, das tarefas e das skills");
    expect(buildGenerationPrompt(`${FOLDER}/spec.md`)).toContain(TASKS_WITHOUT_FULL_SUITE_RULE);
    expect(buildExecutionPrompt({ folder: FOLDER, taskPaths: [`${FOLDER}/task_01.md`] })).toContain(TASKS_WITHOUT_FULL_SUITE_RULE);
  });
});
