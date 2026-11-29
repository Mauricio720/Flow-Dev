import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewFixLabels, taskTerminalRequests, taskTerminalSessions } from "../src/infra/database/schema";
import { executeInitialPrompt } from "../src/application/services/review/reviewPrompts";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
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
const STAGE = `${FOLDER}/reviews/etapa.md`;
const BATCH_REPORT = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | backend | high | Endpoint | Serviço | — |"].join("\n");

describe("review fix batch legacy cycles", () => {
  it("V-09a keeps a pre-migration cycle without labels on the legacy whole-report path", async () => {
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, BATCH_REPORT), { kind: "wait_message" }], [{ kind: "write_file", path: STAGE, content: "etapa: review\n" }, { kind: "end_turn" }, { kind: "wait_message" }]);
    await world.setup.database.delete(taskReviewFixLabels).where(eq(taskReviewFixLabels.cycleId, world.reviewCycle.id));
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2);
    const [cycle] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.reviewCycle.id));
    const execute = (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id))).find(({ purpose }) => purpose === "review_execute");
    expect(cycle).toMatchObject({ state: "reviewing", stepRole: "review", round: 2 });
    expect(execute).not.toBeUndefined();
    expect(await world.harness.context.readPrompt(execute!.id)).toContain(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT }));
  });

  it("V-09b pauses on a correction permission request and resumes the same running batch after approval", async () => {
    const permission = { kind: "permission" as const, toolName: "Bash", input: { command: "pnpm test" } };
    const execute = [permission, { kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, BATCH_REPORT), { kind: "wait_message" }], execute, { permissions: undefined });
    await cycleAtCurrentTime(world.worker);
    await tickUntil(world, (current) => current.state === "executing");
    const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.purpose, "review_execute"));
    await world.setup.database.update(taskTerminalSessions).set({ permissionMode: "ask_all" }).where(eq(taskTerminalSessions.id, session!.id));
    await cycleAtCurrentTime(world.worker);
    const [request] = await world.setup.database.select().from(taskTerminalRequests).where(eq(taskTerminalRequests.sessionId, session!.id));
    expect(request).toMatchObject({ kind: "permission", status: "pending" });
    await cycleAtCurrentTime(world.worker);
    expect(await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.reviewCycle.id))).toMatchObject([{ state: "executing", stepRole: "execute", round: 1 }]);
    await new DrizzleSessionRequestDao(world.setup.database).answerIfPending({ requestId: request!.id, answer: { decision: "allow" }, answeredBy: world.setup.ownerId, at: world.worker.clock.now() });
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2);
    expect((await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.purpose, "review_execute"))).map(({ id }) => id)).toEqual([session!.id]);
  });
});
