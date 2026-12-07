import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskIssueClaims, taskReviewCycles, taskTerminalMessages, taskTerminalSessions, tasks } from "../src/infra/database/schema";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { ReviewStepFailure } from "../src/application/services/review/reviewStepFailure";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("QA cycle failures", () => {
  it.each(["interrupted", "ended"] as const)("fails testing when the QA session is %s", async (status) => {
    const world = await qaCycleWorkerWorld(() => qaWithPlan([{ kind: "wait_message" }]));
    await until(world, (current) => current.stepRole === "qa");
    const current = await row(world);
    world.clock.advance(1_000);
    await world.setup.database.update(taskTerminalSessions).set({ status, lastSignalAt: world.clock.now() }).where(eq(taskTerminalSessions.id, current.reviewSessionId!));
    const cycles = new DrizzleReviewCycleWorkerDao(world.setup.database);
    const stored = (await cycles.listForHost(world.worker.hostId)).find((candidate) => candidate.id === current.id)!;
    await new ReviewStepFailure({ cycles, now: world.clock.now, log: world.log }).run(stored);
    expect(await row(world)).toMatchObject({ state: "failed", stepRole: "qa", round: 1, failure: "A sessão foi interrompida ou encerrada antes de terminar a etapa." });
  });

  it("fails testing with the usage limit note when the account limit stopped the QA session", async () => {
    const world = await qaCycleWorkerWorld(() => qaWithPlan([{ kind: "wait_message" }]));
    await until(world, (current) => current.stepRole === "qa");
    const current = await row(world);
    world.clock.advance(1_000);
    const limitNote = "Limite de uso da conta CLAUDE DEV atingido. Libera às 20:30; tente de novo depois disso ou use outra conta.";
    await world.setup.database.insert(taskTerminalMessages).values({ sessionId: current.reviewSessionId!, role: "system", content: limitNote, occurredAt: world.clock.now() });
    await world.setup.database.update(taskTerminalSessions).set({ status: "interrupted", lastSignalAt: world.clock.now() }).where(eq(taskTerminalSessions.id, current.reviewSessionId!));
    const cycles = new DrizzleReviewCycleWorkerDao(world.setup.database);
    const stored = (await cycles.listForHost(world.worker.hostId)).find((candidate) => candidate.id === current.id)!;
    await new ReviewStepFailure({ cycles, now: world.clock.now, log: world.log }).run(stored);
    expect(await row(world)).toMatchObject({ state: "failed", stepRole: "qa", failure: limitNote });
  });

  it("stops QA and ends both sessions when planning is no longer approved", async () => {
    const report = "docs/qa/reports/falha.md";
    const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa_execute" ? [{ kind: "wait_message" }] : qaWithPlan([
      { kind: "write_file", path: report, content: "# Falha\n" }, { kind: "write_file", path: QA_STAGE, content: `relatorio: ${report}\netapa: execute\n` }, { kind: "end_turn" }, { kind: "wait_message" },
    ]));
    await until(world, (current) => current.state === "executing" && current.executeSessionId !== null);
    await world.setup.database.update(tasks).set({ planningStatus: "in_progress" }).where(eq(tasks.id, world.setup.taskId));
    await cycle(world);
    expect(await row(world)).toMatchObject({ state: "stopped", stopReason: "O planejamento não está mais aprovado." });
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    expect(sessions.map(({ status }) => status)).toEqual(["ended", "ended"]);
  });
  it("V-06d records blocked QA reasons in planning and test stages", async () => {
    const plan = await qaCycleWorkerWorld(() => blocked("browser indisponível"));
    await until(plan, (row) => row.state === "failed");
    expect(await row(plan)).toMatchObject({ failure: "O QA não conseguiu testar: browser indisponível", stepRole: "qa_plan", round: 1 });

    const test = await qaCycleWorkerWorld(() => qaWithPlan(blocked("app indisponível")));
    await until(test, (row) => row.state === "failed");
    expect(await row(test)).toMatchObject({ failure: "O QA não conseguiu testar: app indisponível", stepRole: "qa", round: 1 });
  });

  it("V-06d uses the blocked fallback and V-06e fails an invalid or stale stage document", async () => {
    const blockedWorld = await qaCycleWorkerWorld(() => blocked());
    await until(blockedWorld, (current) => current.state === "failed");
    expect(await row(blockedWorld)).toMatchObject({ failure: "O QA não conseguiu testar: motivo não informado" });

    const invalid = await qaCycleWorkerWorld(() => [{ kind: "write_file", path: QA_STAGE, content: "etapa: desconhecida\n" }, { kind: "end_turn" }]);
    await until(invalid, (current) => current.state === "failed");
    expect(await row(invalid)).toMatchObject({ failure: `A sessão de QA terminou sem atualizar ${QA_STAGE}.`, stepRole: "qa_plan" });
  });

  it("V-06g fails launch errors and V-06h stops when operator ownership is lost", async () => {
    const failed = await qaCycleWorkerWorld(() => [{ kind: "fail", detail: "Agente QA indisponível" }]);
    await until(failed, (current) => current.state === "failed");
    expect(await row(failed)).toMatchObject({ failure: "Agente QA indisponível", stepRole: "qa_plan" });

    const stopped = await qaCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await cycle(stopped);
    await cycle(stopped);
    await stopped.setup.database.delete(taskIssueClaims).where(eq(taskIssueClaims.taskId, stopped.setup.taskId));
    await cycle(stopped);
    expect(await row(stopped)).toMatchObject({ state: "stopped", stopReason: "Você não opera mais este trabalho." });
    const sessions = await stopped.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, stopped.qaCycle.id));
    expect(sessions.map(({ status }) => status)).toEqual(["ended"]);
  });
});

const QA_STAGE = "docs/specs/login/qa/etapa.md";

function blocked(reason = "") : ScriptStep[] {
  return [{ kind: "write_file", path: QA_STAGE, content: `etapa: bloqueada\n${reason ? `motivo: ${reason}\n` : ""}` }, { kind: "end_turn" }];
}

function qaWithPlan(following: ScriptStep[]): ScriptStep[] {
  return [{ kind: "write_file", path: QA_STAGE, content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" }, ...following];
}

async function until(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, done: (cycle: typeof taskReviewCycles.$inferSelect) => boolean) {
  for (let index = 0; index < 8; index += 1) {
    world.clock.advance(1_000);
    await cycle(world);
    const current = await row(world);
    if (done(current)) return;
  }
  throw new Error("O ciclo QA não alcançou o estado esperado.");
}

async function row(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>) {
  return (await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id)))[0]!;
}
