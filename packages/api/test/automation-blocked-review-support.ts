import { eq } from "drizzle-orm";
import { buildAutomationStep } from "../src/infra/automationStepComposition";
import { buildWorkerParts } from "../src/infra/sessionWorkerParts";
import { taskAcceptanceCriteria, taskArtifacts, taskExecutionReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { automationRow } from "./automation-engine-support";
import { seedAutomation } from "./automation-support";
import { directConfig } from "./automation-direct-world-support";
import { approveReplan } from "./criteria-support";
import { blockedWorld } from "./execution-review-decide-support";
import { HOST_ID } from "./session-interaction-support";
import { RecordingLog } from "./session-worker-support";

const PENDING_ITEMS = { pending: { fulfilled: 3, pending: 1, blocked: 0 }, blocked: { fulfilled: 3, pending: 0, blocked: 1 } };

export async function automatedBlockedReview(verdict: keyof typeof PENDING_ITEMS = "pending") {
  const world = await blockedWorld();
  const { database, taskId } = world.setup;
  await approveReplan(world.setup, new Date());
  await database.update(taskTerminalSessions).set({ status: "waiting", hostId: HOST_ID }).where(eq(taskTerminalSessions.taskId, taskId));
  const [criteria] = await database.select().from(taskAcceptanceCriteria).where(eq(taskAcceptanceCriteria.taskId, taskId));
  const [report] = await database.select().from(taskArtifacts).where(eq(taskArtifacts.taskId, taskId));
  await database.insert(taskExecutionReviewRounds).values({ reviewId: world.review.id, round: 1, criteriaId: criteria!.id, reportArtifactId: report!.id, reportVersion: 1, verdict, ...PENDING_ITEMS[verdict] });
  await seedAutomation(world.setup, { stage: "execution", hostId: HOST_ID, config: directConfig });
  const step = buildAutomationStep(buildWorkerParts(database, { hostId: HOST_ID, tools: { has: async () => true }, log: new RecordingLog() }));
  const automation = () => automationRow(world);
  return { ...world, step, automation };
}
