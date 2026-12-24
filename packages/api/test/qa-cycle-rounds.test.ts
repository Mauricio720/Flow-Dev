import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds } from "../src/infra/database/schema";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { qaExecutionContinuationPrompt } from "../src/application/services/review/cycleProfiles/qaPrompts";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("QA cycle rounds", () => {
  it("reuses execution and sends the continuation after a second rejection", async () => {
    const third = "docs/qa/reports/2026-11-23-login-rodada-3.md";
    const stage = "docs/specs/login/qa/etapa.md";
    const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa_execute" ? [
      ...executeRound(), { kind: "write_file", path: stage, content: "etapa: qa\n\n" }, { kind: "end_turn" }, { kind: "wait_message" },
    ] : [
      ...qaRounds().slice(0, 7),
      { kind: "write_file", path: REPORT_TWO, content: "# Reprovado novamente\n" }, { kind: "write_file", path: stage, content: `relatorio: ${REPORT_TWO}\netapa: execute\n` }, { kind: "end_turn" }, { kind: "wait_message" },
      { kind: "write_file", path: third, content: "# Aprovado\n" }, { kind: "write_file", path: stage, content: `relatorio: ${third}\netapa: aprovada\n` }, { kind: "end_turn" }, { kind: "wait_message" },
    ]);
    await reach(world, (row) => row.state === "approved");
    const [finished] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    expect(finished).toMatchObject({ round: 3, state: "approved" });
    expect(world.runtime.runnerOf(finished!.executeSessionId!).received).toContain(qaExecutionContinuationPrompt({ folder: "docs/specs/login", reportPath: REPORT_TWO }));
  });
  it("records an oversized report written in the checkout and opens execution", async () => {
    const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa_execute" ? [{ kind: "wait_message" }] : [
      { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" },
      { kind: "write_file", path: REPORT_ONE, content: "x".repeat(1_048_577) }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: `relatorio: ${REPORT_ONE}\netapa: execute\n` }, { kind: "end_turn" }, { kind: "wait_message" },
    ]);
    await reach(world, (row) => row.state === "executing");
    const [round] = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.qaCycle.id));
    expect(round).toMatchObject({ verdict: "rejected", reportPath: REPORT_ONE, reportVersionId: null });
    const { QaContentService } = await import("../src/application/services/review/qaContentService");
    const { DrizzleQaContentDao } = await import("../src/infra/database/dao/review/drizzleQaContentDao");
    const content = await new QaContentService(new DrizzleQaContentDao(world.setup.database)).content({ taskId: world.setup.taskId, projectId: world.setup.project.id, cycleId: world.qaCycle.id, round: 1 });
    expect(content).toEqual({ report: { unavailable: "too_large", path: REPORT_ONE }, images: [], summary: { overview: null, operatorActions: null }, bugs: [] });
  });

  it("rejects reuse of a report from the first round in round three", async () => {
    const world = await qaCycleWorkerWorld(() => [
      { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" },
      { kind: "write_file", path: REPORT_ONE, content: "# Relatório repetido\n" }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: `relatorio: ${REPORT_ONE}\netapa: aprovada\n` }, { kind: "end_turn" }, { kind: "wait_message" },
    ]);
    await reach(world, (row) => row.stepRole === "qa");
    await world.setup.database.insert(taskReviewRounds).values([{ cycleId: world.qaCycle.id, number: 1, verdict: "rejected", reportPath: REPORT_ONE }, { cycleId: world.qaCycle.id, number: 2, verdict: "rejected", reportPath: REPORT_TWO }]).onConflictDoUpdate({ target: [taskReviewRounds.cycleId, taskReviewRounds.number], set: { verdict: "rejected", reportPath: REPORT_ONE } });
    await world.setup.database.update(taskReviewCycles).set({ round: 3 }).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await reach(world, (row) => row.state === "failed");
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    expect(row).toMatchObject({ round: 3, failure: "O relatório indicado em docs/specs/login/qa/etapa.md não é novo." });
  });

});

async function reach(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, done: (row: typeof taskReviewCycles.$inferSelect) => boolean) {
  let lastState = "unknown";
  for (let attempt = 0; attempt < 12; attempt += 1) {
    await cycle(world);
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    lastState = `${row?.state}/${row?.stepRole}/${row?.round}`;
    if (row && done(row)) return;
    world.clock.advance(1_000);
  }
  throw new Error(`QA não alcançou o estado esperado; último estado: ${lastState}.`);
}

const REPORT_ONE = "docs/qa/reports/2026-11-23-login-rodada-1.md";
const REPORT_TWO = "docs/qa/reports/2026-11-23-login-rodada-2.md";

function qaRounds(): ScriptStep[] {
  return [
    { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" },
    { kind: "write_file", path: REPORT_ONE, content: "# QA: bugs abertos\n\n![captura ausente](capturas/ausente.png)\n" }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: `relatorio: ${REPORT_ONE}\netapa: execute\n` }, { kind: "end_turn" }, { kind: "wait_message" },
    { kind: "write_file", path: REPORT_TWO, content: "# QA: aprovado após correção\n" }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: `relatorio: ${REPORT_TWO}\netapa: aprovada\n` }, { kind: "end_turn" }, { kind: "wait_message" },
  ];
}

function executeRound(): ScriptStep[] {
  return [{ kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "etapa: qa\n" }, { kind: "end_turn" }, { kind: "wait_message" }];
}
