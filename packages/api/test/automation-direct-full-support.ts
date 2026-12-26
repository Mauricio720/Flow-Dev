import { eq } from "drizzle-orm";
import { buildAutomationStep } from "../src/infra/automationStepComposition";
import { buildWorkerParts } from "../src/infra/sessionWorkerParts";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { taskAcceptanceCriteria, taskExecutionReviewRounds, taskExecutionReviews, taskPublications, taskReviewCycles } from "../src/infra/database/schema";
import { automationRow, engineAutomation } from "./automation-engine-support";
import { directAutomationWorld, directConfig } from "./automation-direct-world-support";
import { HOME_MACHINE } from "./automation-world-support";
import { RecordingLog } from "./session-worker-support";

export async function approvedDirectWorld() {
  const world = await directAutomationWorld();
  const { database, taskId } = world.setup;
  const [review] = await database.update(taskExecutionReviews).set({ state: "approved", round: 1 }).where(eq(taskExecutionReviews.taskId, taskId)).returning();
  const [criteria] = await database.update(taskAcceptanceCriteria).set({ status: "approved", decidedByUserId: world.setup.ownerId, decidedAt: new Date(), decisionRequestKey: crypto.randomUUID() }).where(eq(taskAcceptanceCriteria.taskId, taskId)).returning();
  await database.insert(taskExecutionReviewRounds).values({ reviewId: review!.id, round: 1, criteriaId: criteria!.id, reportArtifactId: criteria!.artifactId, reportVersion: 1, verdict: "approved", fulfilled: 4, pending: 0, blocked: 0 });
  await engineAutomation(world, { stage: "execution", config: directConfig });
  await new DrizzleSessionHostDao(database).beat({ hostId: HOME_MACHINE, workerId: "worker-1", heartbeatAt: new Date() });
  const step = buildAutomationStep(buildWorkerParts(database, { env: world.harness.env, hostId: HOME_MACHINE, tools: { has: async () => true }, log: new RecordingLog() }));
  const cycles = () => database.select().from(taskReviewCycles);
  const publications = () => database.select().from(taskPublications);
  return { ...world, step, cycles, publications, automation: () => automationRow(world) };
}
