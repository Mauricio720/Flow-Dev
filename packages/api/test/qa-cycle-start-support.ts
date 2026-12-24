import { eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import type { qaCycleWorld } from "./qa-cycle-support";

type World = Awaited<ReturnType<typeof qaCycleWorld>>;
type SeedCycleInput = { world: World; kind?: "review" | "qa" | "regression"; state?: string; reviewer?: { agent: "claude" | "codex"; model: string; effort: string }; executor?: { agent: "claude" | "codex"; model: string; effort: string }; startedAt?: Date };

export const EXECUTOR = { agent: "claude" as const, model: "sonnet", effort: "high" };

export async function seedCycle({ world, kind = "review", state = "approved", reviewer = { agent: "claude", model: "opus", effort: "max" }, executor = EXECUTOR, startedAt = new Date("2026-11-01T00:00:00Z") }: SeedCycleInput) {
  const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: world.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer, executor, tasksFolder: "docs/specs/login", partial: false, basis: "tasks", criteriaId: null, kind });
  await world.setup.database.update(taskReviewCycles).set({ state, startedAt }).where(eq(taskReviewCycles.id, cycle.id));
  return cycle;
}
