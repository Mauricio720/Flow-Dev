import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleTerminalExecutionDao } from "../src/infra/database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleReviewFixBatchDao } from "../src/infra/database/dao/review/drizzleReviewFixBatchDao";
import { closeTaskFixture } from "./task-api-support";
import { EXECUTOR, reviewCycleWorld, reviewInput, seedReviewTasks } from "./review-cycle-support";
import { sessionValues } from "./terminal-tracking-support";

afterEach(closeTaskFixture);
const AT = new Date("2026-11-28T12:00:00Z");

it("V-12h names each fix session after the label of its batch", async () => {
  const world = await reviewCycleWorld();
  await seedReviewTasks(world);
  const cycle = await world.service.start(reviewInput(world, { fixes: { default: EXECUTOR, byType: [] } }));
  await world.setup.database.insert(taskReviewRounds).values({ cycleId: cycle.id, number: 1, verdict: "rejected" });
  const [session] = await world.setup.database.insert(taskTerminalSessions).values(sessionValues(world.setup, world.decisionId, { purpose: "review_execute" })).returning();
  const batches = new DrizzleReviewFixBatchDao(world.setup.database);
  await batches.saveBatches({ cycleId: cycle.id, round: 1, batches: [1, 2].map((number) => ({ position: number, number, label: "backend", complexity: "medium", findings: "Achado" })) });
  const [first, second] = await batches.listBatches(cycle.id);
  await batches.startBatch({ cycleId: cycle.id, batchId: first!.id, sessionId: session!.id, at: AT });
  await batches.finishBatch({ cycleId: cycle.id, batchId: first!.id, at: AT });
  await batches.startBatch({ cycleId: cycle.id, batchId: second!.id, sessionId: session!.id, at: AT });
  const sessions = await new DrizzleTerminalExecutionDao(world.setup.database).sessionsOf(world.setup.taskId);
  expect(sessions.find((item) => item.id === session!.id)?.fixLabel).toBe("backend");
  expect(sessions.filter((item) => item.id !== session!.id).map((item) => item.fixLabel)).toEqual(sessions.filter((item) => item.id !== session!.id).map(() => null));
});
