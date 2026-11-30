import { afterEach, describe, expect, it } from "vitest";
import { and, asc, eq } from "drizzle-orm";
import { caveatsPrompt, batchCaveatsPrompt } from "../src/application/services/review/reviewPrompts";
import { taskReviewCycles, taskReviewFixBatches, taskTerminalSessions } from "../src/infra/database/schema";
import { cycleAtCurrentTime, tickUntil } from "./review-cycle-sessions-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { FOLDER } from "./plan-support";
import { reviewCycleWorkerWorld, reviewFixBatchReportScript } from "./review-cycle-world";

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

const REPORT = `${FOLDER}/reviews/review-004.md`;
const NEXT = `${FOLDER}/reviews/review-005.md`;
const STAGE = `${FOLDER}/reviews/etapa.md`;
const CAVEATS = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | frontend | low | Contraste | Tela | — |", "| 2 | chore | low | Log | Serviço | 1 |"].join("\n");

async function action(world: Awaited<ReturnType<typeof reviewCycleWorkerWorld>>, actionName: "fix" | "stop") {
  const [cycle] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.reviewCycle.id));
  return world.service.request({ taskId: world.setup.taskId, cycleId: cycle!.id, revision: cycle!.revision, action: actionName, by: world.setup.ownerId, at: world.worker.clock.now() });
}

describe("review fix batch caveats and finish", () => {
  it("V-08a executes caveat batches in order with the caveats prompt before the next review", async () => {
    const review = [...reviewFixBatchReportScript(REPORT, CAVEATS).map((step) => step.kind === "write_file" && step.path.includes("etapa.md") ? { ...step, content: `etapa: ressalvas\nrelatorio: ${REPORT}\n` } : step), { kind: "wait_message" as const }, { kind: "write_file" as const, path: NEXT, content: "Aprovado" }, { kind: "write_file" as const, path: STAGE, content: `etapa: aprovada\nrelatorio: ${NEXT}\n` }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    let execution = 0;
    const execute = () => execution++ === 0 ? [{ kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }] : [{ kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 2\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const world = await reviewCycleWorkerWorld(review, execute);
    await tickUntil(world, (current) => current.state === "caveats");
    await action(world, "fix");
    await tickUntil(world, (current) => current.state === "approved");
    const batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewFixBatches.position));
    expect(batches.map(({ number, state }) => [number, state])).toEqual([[1, "done"], [2, "done"]]);
    expect(await world.harness.context.readPrompt(batches[0]!.sessionId!)).toContain(batchCaveatsPrompt({ reportPath: REPORT, batchNumber: 1 }));
    expect(await world.harness.context.readPrompt(batches[1]!.sessionId!)).toContain(batchCaveatsPrompt({ reportPath: REPORT, batchNumber: 2 }));
    await cycleAtCurrentTime(world.worker);
  });

  it("V-08b uses the caveats whole-report instruction when no table can be read", async () => {
    const report = [{ kind: "write_file" as const, path: REPORT, content: "Nenhuma correção." }, { kind: "write_file" as const, path: STAGE, content: `etapa: ressalvas\nrelatorio: ${REPORT}\n` }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const execute = [{ kind: "write_file" as const, path: STAGE, content: "etapa: review\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const world = await reviewCycleWorkerWorld(report, execute);
    await tickUntil(world, (current) => current.state === "caveats");
    await action(world, "fix");
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2);
    const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.purpose, "review_execute"));
    expect(await world.harness.context.readPrompt(session!.id)).toContain(caveatsPrompt({ folder: FOLDER, reportPath: REPORT }));
    expect((await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id))).map(({ number, label }) => [number, label])).toEqual([[null, "(padrão)"]]);
  });

  it("V-08c skips pending batches and requests every label session to end after stop", async () => {
    const report = CAVEATS.replace("frontend", "backend").replace("chore", "refactor").replace("| 2 | refactor | low | Log | Serviço | 1 |", "| 2 | refactor | low | Log | Serviço | 1 |\n| 3 | backend | low | Endpoint | API | 2 |");
    let execution = 0;
    const execute = () => execution++ === 0 ? [{ kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }, { kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 3\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }] : [{ kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 2\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, report).map((step) => step.kind === "write_file" && step.path.includes("etapa.md") ? { ...step, content: `etapa: execute\nrelatorio: ${REPORT}\n` } : step), { kind: "wait_message" }], execute);
    for (let tick = 0; tick < 20; tick += 1) {
      await cycleAtCurrentTime(world.worker);
      const running = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.state, "running"));
      if (running[0]?.number === 3) break;
    }
    const [third] = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.number, 3));
    expect(third?.state).toBe("running");
    await world.setup.database.update(taskReviewFixBatches).set({ state: "pending", sessionId: null }).where(and(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id), eq(taskReviewFixBatches.number, 3)));
    await action(world, "stop");
    await cycleAtCurrentTime(world.worker);
    const batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewFixBatches.position));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id));
    expect(batches.map(({ state }) => state)).toEqual(["done", "done", "skipped"]);
    expect(sessions.filter(({ purpose }) => purpose === "review_execute")).toHaveLength(2);
    expect(sessions.filter(({ purpose }) => purpose === "review_execute").map(({ status }) => status)).toEqual(["ended", "ended"]);
  });
});
