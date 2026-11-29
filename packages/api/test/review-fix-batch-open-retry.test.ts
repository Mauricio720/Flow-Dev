import { afterEach, describe, expect, it } from "vitest";
import { asc, eq } from "drizzle-orm";
import { taskReviewFixBatches, taskTerminalSessions } from "../src/infra/database/schema";
import { ScriptedSessionRuntime } from "../src/infra/terminal/scriptedSessionRuntime";
import type { RuntimeStartInput } from "../src/application/terminal/agentSessionRuntime";
import { batchStartPrompt } from "../src/application/services/review/reviewPrompts";
import { cycleAtCurrentTime, tickUntil } from "./review-cycle-sessions-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { FOLDER } from "./plan-support";
import { reviewCycleWorkerWorld, reviewFixBatchReportScript } from "./review-cycle-world";
import { requestRetry } from "./review-fix-batches-failure-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });
const REPORT = `${FOLDER}/reviews/review-004.md`;
const STAGE = `${FOLDER}/reviews/etapa.md`;
const PLAN = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | backend | high | API | Endpoint | — |", "| 2 | refactor | medium | Módulo | Código | 1 |", "| 3 | backend | low | Teste | API | 2 |"].join("\n");

class FailingLaunchRuntime extends ScriptedSessionRuntime {
  private reviewLaunches = 0;
  constructor(private readonly failAt: number, report: string) {
    let successfulOpens = 0;
    super({ script: (context) => context.purpose === "review" ? [{ kind: "write_file", path: REPORT, content: report }, { kind: "write_file", path: STAGE, content: `etapa: execute\nrelatorio: ${REPORT}\n` }, { kind: "end_turn" }, { kind: "wait_message" }] : [{ kind: "write_file", path: STAGE, content: `etapa: review\nlote: ${++successfulOpens}\n` }, { kind: "end_turn" }, { kind: "wait_message" }] });
  }
  override start(input: RuntimeStartInput) {
    if (input.purpose === "review_execute" && ++this.reviewLaunches === this.failAt) throw new Error("launch failed");
    return super.start(input);
  }
}

describe("review fix batch failed launch retry", () => {
  it.each([1, 2])("retries the batch whose session failed to open (failed launch %s)", async (failAt) => {
    const runtime = new FailingLaunchRuntime(failAt, PLAN);
    const fixes = { default: { agent: "claude" as const, model: "opus", effort: "high" }, byType: [{ type: "backend" as const, choice: { agent: "claude" as const, model: "opus", effort: "high" } }, { type: "refactor" as const, choice: { agent: "claude" as const, model: "sonnet", effort: "low" } }] };
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, PLAN), { kind: "wait_message" }], [], { runtimes: { claude: runtime } }, fixes);
    await tickUntil(world, (cycle) => cycle.state === "failed");
    const before = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewFixBatches.position));
    if (failAt === 2) expect(before.map(({ state }) => state)).toEqual(["done", "running", "pending"]);
    else expect(before.map(({ state }) => state)).toEqual(["running", "pending", "pending"]);
    await requestRetry(world);
    let batches = before;
    for (let tick = 0; tick < 20; tick += 1) {
      await cycleAtCurrentTime(world.worker);
      batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewFixBatches.position));
      if (batches[failAt - 1]?.sessionId) break;
    }
    const reopened = batches[failAt - 1]!;
    const session = (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, reopened.sessionId!)))[0]!;
    expect(batches.map(({ state }) => state)).toEqual(failAt === 2 ? ["done", "running", "pending"] : ["running", "pending", "pending"]);
    expect([session.agent, session.model, session.effort]).toEqual(failAt === 2 ? ["claude", "sonnet", "low"] : ["claude", "opus", "high"]);
    expect(await world.harness.context.readPrompt(session.id)).toContain(batchStartPrompt({ reportPath: REPORT, batchNumber: failAt }));
  });
});
