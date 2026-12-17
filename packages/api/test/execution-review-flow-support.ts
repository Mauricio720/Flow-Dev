import { eq } from "drizzle-orm";
import type { ExecutionReviewState } from "../src/application/database/dao/executionReviewDao";
import { DrizzleExecutionReviewDao } from "../src/infra/database/dao/execution-review/drizzleExecutionReviewDao";
import { taskAcceptanceCriteria, taskArtifacts, taskExecutionReviews, taskPlanningDecisions, taskTerminalEvents } from "../src/infra/database/schema";
import type { PlanningSetup } from "./planning-support";
import { insertFlowDevSession } from "./session-interaction-support";

export const FLOW_CRITERIA_PATH = "docs/specs/aviso/criterios.md";
export const FLOW_CRITERIA_FOLDER = "docs/specs/aviso";
const CRITERIA_APPROVED_AT = new Date("2020-01-01T00:00:00Z");

type SeedInput = { setup: PlanningSetup; decisionId?: string; state: ExecutionReviewState; openedAt?: Date; sessionOverrides?: Record<string, unknown> };

async function seedApprovedCriteria(setup: PlanningSetup, decisionId: string, sessionId: string) {
  const [artifact] = await setup.database.insert(taskArtifacts).values({ taskId: setup.taskId, projectId: setup.project.id, relativePath: FLOW_CRITERIA_PATH }).returning();
  const [criteria] = await setup.database.insert(taskAcceptanceCriteria).values({ taskId: setup.taskId, planningDecisionId: decisionId, sessionId, path: FLOW_CRITERIA_PATH, artifactId: artifact!.id, artifactVersion: 1, status: "approved", decidedByUserId: setup.ownerId, decidedAt: CRITERIA_APPROVED_AT, decisionRequestKey: crypto.randomUUID() } as never).returning();
  return criteria!;
}

export async function seedExecutionReview({ setup, decisionId, state, openedAt, sessionOverrides = {} }: SeedInput) {
  const planningDecisionId = decisionId ?? (await setup.database.select().from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, setup.taskId)))[0]!.id;
  const session = await insertFlowDevSession(setup, planningDecisionId, { route: "direct_execution", status: "ended", endedAt: new Date(), ...(openedAt ? { openedAt } : {}), ...sessionOverrides });
  const criteria = await seedApprovedCriteria(setup, planningDecisionId, session.id);
  await setup.database.insert(taskTerminalEvents).values({ sessionId: session.id, kind: "waiting", summary: "Turn ended", occurredAt: new Date() });
  const dao = new DrizzleExecutionReviewDao(setup.database);
  const review = await setup.database.transaction((tx) => dao.create(tx as never, { taskId: setup.taskId, executionSessionId: session.id, reviewer: { mode: "same" } }));
  const decision = state === "accepted" ? { decidedByUserId: setup.ownerId, decidedAt: new Date(), decisionRequestKey: crypto.randomUUID() } : {};
  await setup.database.update(taskExecutionReviews).set({ state, round: 1, ...decision }).where(eq(taskExecutionReviews.id, review.id));
  return { session, review, criteria };
}

export function setReviewState(setup: PlanningSetup, reviewId: string, state: ExecutionReviewState) {
  const decision = state === "accepted" ? { decidedByUserId: setup.ownerId, decidedAt: new Date(), decisionRequestKey: crypto.randomUUID() } : {};
  return setup.database.update(taskExecutionReviews).set({ state, ...decision }).where(eq(taskExecutionReviews.id, reviewId));
}
