import { afterEach, describe, expect, it } from "vitest";
import { asc, eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewFixBatches } from "../src/infra/database/schema";
import type { ReviewCycleRecord } from "../src/application/database/dao/reviewCycleDao";
import { retryReviewCycle } from "../src/application/services/review/reviewStepRetry";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycleAtCurrentTime, tickUntil } from "./review-cycle-sessions-support";
import { reviewCycleWorkerWorld } from "./review-cycle-world";
import { seedAutomation } from "./automation-support";
import { cycleRow, sessionsOf } from "./review-cycle-rounds-support";
import { FOLDER } from "./plan-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const REPORT = `${FOLDER}/reviews/review-004.md`;
const QA_REPORT = "docs/qa/reports/2026-12-26-retry.md";
const STAGE = `${FOLDER}/reviews/etapa.md`;
const TABLE = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | backend | high | Endpoint | API | — |", "| 2 | refactor | medium | Acoplamento | Módulo | — |"].join("\n");

describe("retry after review round limit", () => {
  it("clears the limit failure and starts typed correction batches with configured models", async () => {
    const world = await reviewCycleWorkerWorld([{ kind: "write_file", path: REPORT, content: TABLE }, { kind: "write_file", path: STAGE, content: `etapa: execute\nrelatorio: ${REPORT}\n` }, { kind: "end_turn" }, { kind: "wait_message" }], [{ kind: "wait_message" }], {}, { default: { agent: "claude", model: "sonnet", effort: "high" }, byType: [{ type: "backend", choice: { agent: "claude", model: "opus", effort: "high" } }, { type: "refactor", choice: { agent: "claude", model: "haiku", effort: "medium" } }] });
    await seedAutomation(world.setup, { stageRules: { roundLimit: 1, acceptCaveats: false } });
    await tickUntil(world, (row) => row.state === "failed");
    const failed = await cycleRow(world);
    await world.service.request({ taskId: world.setup.taskId, cycleId: failed.id, revision: failed.revision, action: "retry", by: world.setup.ownerId, at: world.worker.clock.now() });
    await cycleAtCurrentTime(world.worker);
    const retried = await cycleRow(world);
    const batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, failed.id)).orderBy(asc(taskReviewFixBatches.position));
    const sessions = await sessionsOf(world);
    const executor = sessions.find((session) => session.id === retried.executeSessionId);
    expect(retried).toMatchObject({ state: "executing", stepRole: "execute", failureCode: null, round: 1 });
    expect(batches.map(({ label, state }) => [label, state])).toEqual([["backend", "running"], ["refactor", "pending"]]);
    expect(executor).toMatchObject({ purpose: "review_execute", agent: "claude", model: "opus", effort: "high" });
    expect(await world.harness.context.readPrompt(executor!.id)).toContain("Corrija apenas o lote 1");
  });

  it("retries QA correction using the last report and opens the next review round", async () => {
    const world = await reviewCycleWorkerWorld();
    const cycle = { ...world.reviewCycle, kind: "qa", state: "failed", stepRole: "execute", failureCode: "round_limit", tasksFolder: FOLDER } as ReviewCycleRecord;
    const opened: Array<{ role: string; reportPath: string }> = [];
    await retryReviewCycle({ cycle, cycles: { transition: async ({ next }) => ({ ...cycle, state: next.state, stepRole: next.role, failureCode: null }), previousReportPath: async () => QA_REPORT, sessionTurn: async () => null, roundVerdict: async () => "rejected", roundReviewReport: async () => ({ reportPath: QA_REPORT, reportVersionId: "report-version" }) } as never, batches: {} as never, fixes: {} as never, open: { open: async ({ role, reportPath }) => { opened.push({ role, reportPath }); return "session"; } }, messenger: { send: async () => undefined }, now: () => new Date("2026-12-26T12:00:00Z") });
    expect(opened).toEqual([{ role: "execute", reportPath: QA_REPORT }]);
  });
});
