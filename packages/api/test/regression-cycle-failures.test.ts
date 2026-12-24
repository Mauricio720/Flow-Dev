import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskIssueClaims, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { regressionCycleWorkerWorld } from "./regression-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

const REPORT_PATH = "docs/specs/login/regressao/2026-11-23-rodada-1.md";
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("regression cycle failures", () => {
  it("V-06f records the blocked reason and retries the same round", async () => {
    const world = await regressionCycleWorkerWorld(blockedThenGreen);
    await until(world, (current) => current.state === "failed");
    const failed = await currentCycle(world);
    expect(failed).toMatchObject({ failure: "A Regressão não conseguiu rodar a suíte: banco de teste indisponível", stepRole: "regression", round: 1 });
    expect(world.log.entries).toContainEqual(expect.objectContaining({ event: "[review] stage_read", fields: expect.objectContaining({ role: "regression", stage: "bloqueada" }) }));
    await request(world, failed, "retry");
    await until(world, (current) => current.state === "approved");
    const rounds = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.regressionCycle.id));
    expect(rounds).toHaveLength(1);
    expect(rounds[0]).toMatchObject({ number: 1, verdict: "approved", reportPath: REPORT_PATH });
  });

  it("V-06g stops and ends the regression session when the operator loses the work", async () => {
    const world = await regressionCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await until(world, (current) => current.reviewSessionId !== null);
    await world.setup.database.delete(taskIssueClaims).where(eq(taskIssueClaims.taskId, world.setup.taskId));
    await cycle(world);
    const stopped = await currentCycle(world);
    expect(stopped).toMatchObject({ state: "stopped", stopReason: "Você não opera mais este trabalho." });
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.regressionCycle.id));
    expect(sessions.map((session) => session.status)).toEqual(["ended"]);
  });

  it("V-06h fails a report that exceeds 1 MB without recording an approved round", async () => {
    const world = await regressionCycleWorkerWorld(() => [{ kind: "write_file", path: REPORT_PATH, content: `## Falhas\n| ID | Teste | Classificação | Evidência |\n${"x".repeat(1_048_577)}` }, { kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: `etapa: aprovada\nrelatorio: ${REPORT_PATH}\n` }, { kind: "end_turn" }, { kind: "wait_message" }]);
    await until(world, (current) => current.state === "failed");
    expect(await currentCycle(world)).toMatchObject({ failure: "O relatório de Regressão excede 1 MB.", stepRole: "regression" });
    expect(await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.regressionCycle.id))).toEqual([]);
  });

  it("V-06i retries a correction failure on execute and keeps the same round", async () => {
    const world = await regressionCycleWorkerWorld(incompleteFix);
    await until(world, (current) => current.state === "caveats");
    await request(world, await currentCycle(world), "fix");
    await until(world, (current) => current.state === "failed");
    const failed = await currentCycle(world);
    expect(failed).toMatchObject({ stepRole: "execute", round: 1, failure: expect.stringContaining("etapa.md") });
    await request(world, failed, "retry");
    const retried = await currentCycle(world);
    expect(retried).toMatchObject({ state: "executing", stepRole: "execute", round: 1 });
    const execution = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, retried.executeSessionId!));
    expect(execution[0]?.purpose).toBe("regression_execute");
  });
});

async function request(world: Awaited<ReturnType<typeof regressionCycleWorkerWorld>>, current: typeof taskReviewCycles.$inferSelect, action: "fix" | "retry") {
  await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: current.id, revision: current.revision, action, by: world.setup.ownerId, at: world.clock.now() });
  await cycle(world);
}

async function currentCycle(world: Awaited<ReturnType<typeof regressionCycleWorkerWorld>>) {
  return (await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id)))[0]!;
}

async function until(world: Awaited<ReturnType<typeof regressionCycleWorkerWorld>>, done: (cycle: typeof taskReviewCycles.$inferSelect) => boolean) {
  for (let tick = 0; tick < 12; tick += 1) {
    await cycle(world);
    const current = await currentCycle(world);
    if (done(current)) return current;
    world.clock.advance(1_000);
  }
  throw new Error("A Regressão não alcançou o estado esperado.");
}

function blockedThenGreen(context: ScriptContext): ScriptStep[] {
  if (context.purpose !== "regression") return [{ kind: "wait_message" }];
  return [{ kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: "etapa: bloqueada\nmotivo: banco de teste indisponível\n" }, { kind: "end_turn" }, { kind: "wait_message" }, ...approvedSteps()];
}

function incompleteFix(context: ScriptContext): ScriptStep[] {
  if (context.purpose === "regression_execute") return [{ kind: "end_turn" }, { kind: "wait_message" }];
  return [{ kind: "write_file", path: REPORT_PATH, content: "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|\n| F-01 | login | feature | falha |\n## Correções sugeridas\n### F-01\nAjustar o login." }, { kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: `etapa: quebras\nrelatorio: ${REPORT_PATH}\n` }, { kind: "end_turn" }, { kind: "wait_message" }];
}

function approvedSteps(): ScriptStep[] {
  return [{ kind: "write_file", path: REPORT_PATH, content: "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|" }, { kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: `etapa: aprovada\nrelatorio: ${REPORT_PATH}\n` }, { kind: "end_turn" }, { kind: "wait_message" }];
}
