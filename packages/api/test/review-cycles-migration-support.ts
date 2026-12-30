import { eq } from "drizzle-orm";
import { taskArtifactVersions, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { artifactWorld, sessionValues, versionValues, world } from "./terminal-tracking-support";

type World = Awaited<ReturnType<typeof world>>;

export function cycleValues({ setup }: World, overrides: Record<string, unknown> = {}) {
  return { taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/test", partial: false, ...overrides } as never;
}

export async function violated(operation: Promise<unknown>) {
  try {
    await operation;
    return null;
  } catch (error) {
    return (error as { cause?: { constraint_name?: string } }).cause?.constraint_name ?? "other";
  }
}

export async function seedRollbackRows(context: Awaited<ReturnType<typeof artifactWorld>>) {
  const { setup, artifact, decisionId } = context;
  const [version] = await setup.database.insert(taskArtifactVersions).values(versionValues(artifact.id)).returning();
  const [review] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "review" })).returning();
  const [execute] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "review_execute" })).returning();
  const [cycle] = await setup.database.insert(taskReviewCycles).values(cycleValues({ setup, decisionId }, { reviewSessionId: review!.id, executeSessionId: execute!.id })).returning();
  await setup.database.update(taskTerminalSessions).set({ reviewCycleId: cycle!.id }).where(eq(taskTerminalSessions.id, review!.id));
  await setup.database.update(taskTerminalSessions).set({ reviewCycleId: cycle!.id }).where(eq(taskTerminalSessions.id, execute!.id));
  await setup.database.insert(taskReviewRounds).values({ cycleId: cycle!.id, number: 1, reviewSessionId: review!.id, executeSessionId: execute!.id, verdict: "rejected", reportPath: "reviews/review-004.md", reportVersionId: version!.id });
  return { cycleId: cycle!.id, sessionIds: [review!.id, execute!.id] };
}
