import { eq } from "drizzle-orm";
import { ExecutionReviewReader } from "../src/application/services/execution-review/executionReviewReader";
import { ExecutionReviewService } from "../src/application/services/execution-review/executionReviewService";
import { SessionControlAuthorization } from "../src/application/services/terminal/sessionControlAuthorization";
import { taskExecutionReviews, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleCriteriaDao } from "../src/infra/database/dao/terminal/drizzleCriteriaDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { reviewWorld } from "./execution-review-support";
import { insertFlowDevSession } from "./session-interaction-support";
import { RecordingLog } from "./session-worker-support";

export const DECIDED_AT = new Date("2026-12-16T15:00:00Z");
const OPERATOR_REQUIRED = Object.assign(new Error("operator_required"), { reason: "operator_required" });
type Reviewer = Parameters<Awaited<ReturnType<typeof reviewWorld>>["createReview"]>[0];

export async function blockedWorld(reviewer: Reviewer = { mode: "same" }) {
  const world = await reviewWorld();
  await world.approve();
  const review = await world.createReview(reviewer);
  const database = world.setup.database;
  const reviewerSession = reviewer?.mode === "other" ? await insertFlowDevSession(world.setup, world.decisionId, { purpose: "execution_review", status: "waiting" }) : null;
  await database.update(taskExecutionReviews).set({ state: "blocked", round: 1, reviewerSessionId: reviewerSession?.id ?? null }).where(eq(taskExecutionReviews.id, review.id));
  const operators = new Set([world.setup.ownerId]);
  const sessions = new DrizzleTerminalSessionDao(database);
  const authorization = { requireOperate: async ({ projectId, taskId, actorId }: { projectId: string; taskId: string; actorId: string }) => { if (!operators.has(actorId)) throw OPERATOR_REQUIRED; return { projectId, taskId, actorId, sourceSnapshotId: "snapshot", claimRevision: 1 }; } };
  const control = new SessionControlAuthorization({ sessions, authorization });
  const log = new RecordingLog();
  const service = new ExecutionReviewService({ reviews: world.dao, control, criteria: new DrizzleCriteriaDao(database), log, now: () => DECIDED_AT });
  const reader = new ExecutionReviewReader({ reviews: world.dao, sessions, control });
  const scope = (overrides: Record<string, unknown> = {}) => ({ projectId: world.setup.project.id, taskId: world.setup.taskId, sessionId: world.session.id, actorId: world.setup.ownerId, requestKey: crypto.randomUUID(), ...overrides });
  const stored = async () => (await database.select().from(taskExecutionReviews).where(eq(taskExecutionReviews.id, review.id)))[0]!;
  const userMessages = (sessionId = world.session.id) => database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, sessionId));
  const sessionRows = () => database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.taskId, world.setup.taskId));
  return { ...world, review, reviewerSession, operators, service, reader, log, scope, stored, userMessages, sessionRows };
}
