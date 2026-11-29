import { afterEach, describe, expect, it } from "vitest";
import { and, asc, eq } from "drizzle-orm";
import { batchStartPrompt } from "../src/application/services/review/reviewPrompts";
import { taskReviewCycles, taskReviewFixBatches, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import type { Database } from "../src/infra/database/client";
import { cycleAtCurrentTime, tickUntil } from "./review-cycle-sessions-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { FOLDER } from "./plan-support";
import { reviewCycleWorkerWorld, reviewFixBatchReportScript } from "./review-cycle-world";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });
const REPORT = `${FOLDER}/reviews/review-004.md`;
const STAGE = `${FOLDER}/reviews/etapa.md`;
const ACTIVE_TURN_STATES = ["opening", "running", "asking", "unconfirmed"];
const PLAN = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | backend | high | API | Endpoint | — |", "| 2 | refactor | medium | Módulo | Código | 1 |", "| 3 | backend | low | Teste | API | 2 |"].join("\n");

describe("review fix batches same-step handover", () => {
  it("V-05b starts the next batch in the same tick and keeps one active session turn", async () => {
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, PLAN), { kind: "wait_message" }], [
      { kind: "write_file", path: STAGE, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" }, { kind: "wait_message" },
      { kind: "write_file", path: STAGE, content: "etapa: review\nlote: 3\n" }, { kind: "end_turn" }, { kind: "wait_message" },
    ]);
    for (let tick = 0; tick < 30; tick += 1) {
      await cycleAtCurrentTime(world.worker);
      const cycle = (await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.reviewCycle.id)))[0]!;
      const batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewFixBatches.position));
      const roundBatches = batches.filter(({ round }) => round === cycle.round);
      const running = roundBatches.find(({ state }) => state === "running");
      if (cycle.state === "executing" && roundBatches.some(({ state }) => state === "pending")) expect(running).toBeDefined();
      if (roundBatches[0]?.state === "done") expect(roundBatches[1]?.state).toBe("running");
      await expectAtMostOneActiveTurn(world.setup.database, world.reviewCycle.id);
      if (running?.number === 2) {
        const prompt = await world.harness.context.readPrompt(running.sessionId!);
        expect(prompt).toContain(batchStartPrompt({ reportPath: REPORT, batchNumber: 2 }));
        return;
      }
    }
    expect.fail("The second batch never became running during the worker tick loop.");
  });
});

async function expectAtMostOneActiveTurn(database: Database, cycleId: string) {
  const sessions = await database.select().from(taskTerminalSessions).where(and(eq(taskTerminalSessions.reviewCycleId, cycleId), eq(taskTerminalSessions.purpose, "review_execute")));
  const cycles = new DrizzleReviewCycleWorkerDao(database);
  const turns = await Promise.all(sessions.map(({ id }) => cycles.sessionTurn(id)));
  const active = turns.filter((turn) => turn && (turn.pending || ACTIVE_TURN_STATES.includes(turn.status)));
  expect(active.length).toBeLessThanOrEqual(1);
}
