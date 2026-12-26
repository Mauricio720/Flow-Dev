import { describe, expect, it } from "vitest";
import { decideExecutionAutomation } from "./automationExecutionDecision";
import { situation } from "./__fixtures__/automationSituations";
import type { DecisionInput } from "./automationDecision";

const choice = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const config = { roundLimit: 3, acceptCaveats: false, review: null, qa: null, regression: { runner: choice, executor: choice }, publication: { choice, baseBranch: "main" } };
const run = (execution: Partial<ReturnType<typeof situation>["execution"]>, route: "plan" | "direct" = "plan") => decideExecutionAutomation({ config, stage: "execution", rules: { roundLimit: 3, acceptCaveats: false }, retries: 0, regressionReruns: 0, situation: situation({ route, execution: { ...situation().execution, tasksComplete: false, ...execution } }) } satisfies DecisionInput);

describe("execution decisions", () => {
  it.each(["session_launch_failed", "launch_refused"])("retries plan launch failure %s", (pauseCode) => {
    expect(run({ pauseCode })).toEqual({ kind: "request", stage: "execution", action: "retry" });
  });

  it("retries interrupted plan and direct sessions", () => {
    expect(run({ sessionStatus: "interrupted" })).toMatchObject({ kind: "request", action: "retry" });
    expect(run({ sessionStatus: "interrupted" }, "direct")).toMatchObject({ kind: "request", action: "retry" });
  });

  it.each(["plan", "direct"] as const)("pauses a %s execution that failed again after its one retry", (route) => {
    const second = decideExecutionAutomation({ config, stage: "execution", rules: { roundLimit: 3, acceptCaveats: false }, retries: 1, regressionReruns: 0, situation: situation({ route, execution: { ...situation().execution, state: "implementing", tasksComplete: false, sessionStatus: "interrupted" } }) });
    expect(second).toEqual({ kind: "pause", stage: "execution", code: "stage_failed", reason: "Não foi possível concluir a Execução." });
  });

  it("pauses on a usage limit before any retry, and not while the plan runs", () => {
    const limited = { sessionStatus: "interrupted", usageLimited: "Libera às 14:00." };
    expect(run(limited)).toEqual({ kind: "pause", stage: "execution", code: "usage_limit", reason: "Libera às 14:00." });
    expect(run({ ...limited, state: "implementing" }, "direct")).toMatchObject({ code: "usage_limit" });
    expect(run({ ...limited, planRunning: true })).toEqual({ kind: "wait" });
  });

  it("resumes a plan run that was already paused when the operator resumed, without pausing again", () => {
    const paused = { pauseCode: "session_unfinished", sessionStatus: "interrupted", planPausedAt: new Date("2026-01-01T02:00:00Z") };
    const after = (resumedAt: string, extra = {}) => decideExecutionAutomation({ config, stage: "execution", rules: { roundLimit: 3, acceptCaveats: false }, retries: 0, regressionReruns: 0, resumedAt: new Date(resumedAt), situation: situation({ execution: { ...situation().execution, tasksComplete: false, ...paused, ...extra } }) });
    expect(after("2026-01-01T03:00:00Z", { endedByOperator: true })).toEqual({ kind: "request", stage: "execution", action: "retry" });
    expect(after("2026-01-01T01:00:00Z", { endedByOperator: true })).toMatchObject({ code: "stage_stopped" });
  });

  it("asks for the missing tasks or runs the plan again when the run ended with open tasks", () => {
    const planProblem = "Distribua todas as tarefas nas sessões do plano. Falta: 04.";
    expect(run({ planProblem })).toEqual({ kind: "pause", stage: "execution", code: "work_changed", reason: planProblem });
    expect(run({ planProblem: null })).toEqual({ kind: "start", stage: "execution" });
  });

  it("waits on unfinished plan tasks and pauses for guard changes", () => {
    expect(run({ pauseCode: "session_unfinished", pauseReason: "A sessão terminou com tarefa aberta." })).toEqual({ kind: "pause", stage: "execution", code: "plan_waiting", reason: "A sessão terminou com tarefa aberta." });
    expect(run({ pauseCode: "folder_changed", pauseReason: "A pasta mudou." })).toEqual({ kind: "pause", stage: "execution", code: "work_changed", reason: "A pasta mudou." });
  });

  it("pauses direct execution for blocked criteria or round limit", () => {
    expect(run({ state: "blocked", verdict: "blocked" }, "direct")).toEqual({ kind: "pause", stage: "execution", code: "criteria_blocked", reason: "A revisão da execução encontrou bloqueio" });
    expect(run({ state: "blocked", verdict: "pending" }, "direct")).toMatchObject({ code: "round_limit" });
  });

  it("moves past the plan run once every task is completed", () => {
    expect(run({ tasksComplete: true, pauseCode: "session_unfinished" })).toMatchObject({ kind: "start" });
  });

  it("pauses operator stops separately from guarded stops", () => {
    expect(run({ endedByOperator: true })).toMatchObject({ code: "stage_stopped", reason: "Você parou a Execução" });
    expect(run({ pauseCode: "claim_lost", pauseReason: "A posse mudou." })).toMatchObject({ code: "work_changed", reason: "A posse mudou." });
  });
});
