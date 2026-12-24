import { taskManualTestGuides, taskPublications, taskReviewCycles, taskReviewFixBatches, taskReviewFixLabels, taskReviewRounds, taskSessionPlanItems, taskSessionPlanRuns, taskSessionPlans } from "../src/infra/database/schema";
import type { PlanningSetup } from "./planning-support";

const FIXED_AT = new Date("2026-12-17T10:00:00.000Z");

export async function seedCycle(setup: PlanningSetup, sessions: { reviewSessionId?: string; executeSessionId?: string } = {}) {
  const [cycle] = await setup.database.insert(taskReviewCycles).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-h", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "high", tasksFolder: "docs/tasks", partial: false, ...sessions }).returning();
  return cycle!;
}

export async function seedRound(setup: PlanningSetup, input: { cycleId: string; reviewSessionId?: string; executeSessionId?: string }) {
  const [round] = await setup.database.insert(taskReviewRounds).values({ number: 1, ...input }).returning();
  return round!;
}

export async function seedFixRows(setup: PlanningSetup, input: { cycleId: string; sessionId: string }) {
  const { cycleId, sessionId } = input;
  const [batch] = await setup.database.insert(taskReviewFixBatches).values({ cycleId, round: 1, position: 1, label: "A", findings: "achado", sessionId }).returning();
  const [label] = await setup.database.insert(taskReviewFixLabels).values({ cycleId, label: "A", agent: "claude", model: "opus", effort: "high", sessionId }).returning();
  return { batch: batch!, label: label! };
}

export async function seedPublication(setup: PlanningSetup, sessionId: string) {
  const [row] = await setup.database.insert(taskPublications).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-h", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "high", branch: "flow/issue-52", baseBranch: "main", issueReference: "closes", state: "publishing", startedAt: FIXED_AT, sessionId }).returning();
  return row!;
}

export async function seedGuide(setup: PlanningSetup, input: { sessionId: string; sourceSessionId: string }) {
  const [row] = await setup.database.insert(taskManualTestGuides).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-h", trigger: "tasks_completed", actorId: setup.ownerId, agent: "claude", model: "opus", effort: "high", state: "generating", ...input }).returning();
  return row!;
}

export async function seedPlanItem(setup: PlanningSetup) {
  const [plan] = await setup.database.insert(taskSessionPlans).values({ taskId: setup.taskId, tasksFolder: "docs/tasks", manifestVersion: 1, updatedBy: setup.ownerId }).returning();
  const [item] = await setup.database.insert(taskSessionPlanItems).values({ planId: plan!.id, position: 1, taskIds: ["task_01"], agent: "claude", model: "opus", effort: "max" }).returning();
  return { plan: plan!, item: item! };
}

export async function seedPlanRun(setup: PlanningSetup, input: { planId: string; itemId: string; sessionId: string }) {
  const [run] = await setup.database.insert(taskSessionPlanRuns).values({ planId: input.planId, hostId: "host-h", startedBy: setup.ownerId, currentItemId: input.itemId, currentSessionId: input.sessionId, requestKey: crypto.randomUUID() }).returning();
  return run!;
}
