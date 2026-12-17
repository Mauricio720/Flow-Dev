import { taskAcceptanceCriteria, taskArtifactVersions, taskArtifacts, taskExecutionReviews, taskTerminalEvents } from "../src/infra/database/schema";
import { DrizzleExecutionReviewDao } from "../src/infra/database/dao/execution-review/drizzleExecutionReviewDao";
import { flowDevWorld } from "./session-interaction-support";

export const CRITERIA_PATH = "docs/specs/aviso/criterios.md";
export const REPORT_PATH = "docs/specs/aviso/revisao.md";
export const CRITERIA_CONTENT = "CA-01 entra sem senha\nCA-02 mostra o erro\nCA-03 limita tentativas\nCA-04 envia o e-mail";
export const APPROVED_AT = new Date("2026-12-16T10:00:00Z");
export const TURN_ENDED_AT = new Date("2026-12-16T10:30:00Z");

export async function reviewWorld(overrides: Record<string, unknown> = {}) {
  const { setup, decisionId, session } = await flowDevWorld({ status: "waiting", route: "direct_execution", ...overrides });
  const [criteriaArtifact] = await setup.database.insert(taskArtifacts).values({ taskId: setup.taskId, projectId: setup.project.id, relativePath: CRITERIA_PATH, latestVersion: 1 }).returning();
  const [reportArtifact] = await setup.database.insert(taskArtifacts).values({ taskId: setup.taskId, projectId: setup.project.id, relativePath: REPORT_PATH }).returning();
  await setup.database.insert(taskArtifactVersions).values({ artifactId: criteriaArtifact!.id, version: 1, skill: "direct-executor", sessionId: session.id, content: CRITERIA_CONTENT, sha256: "c".repeat(64), byteSize: CRITERIA_CONTENT.length, trigger: "stop" });
  const dao = new DrizzleExecutionReviewDao(setup.database);
  const approve = async (sessionId = session.id, decisionOf = decisionId) => {
    const [criteria] = await setup.database.insert(taskAcceptanceCriteria).values({ taskId: setup.taskId, planningDecisionId: decisionOf, sessionId, path: CRITERIA_PATH, artifactId: criteriaArtifact!.id, artifactVersion: 1, status: "approved", decidedByUserId: setup.ownerId, decidedAt: APPROVED_AT, decisionRequestKey: crypto.randomUUID() } as never).returning();
    return criteria!;
  };
  const endTurn = (sessionId = session.id, occurredAt = TURN_ENDED_AT) => setup.database.insert(taskTerminalEvents).values({ sessionId, kind: "waiting", summary: "Turn ended", occurredAt });
  const createReview = (reviewer: { mode: "same" } | { mode: "other"; agent: string; model: string; effort: string | null } = { mode: "same" }, executionSessionId = session.id) => setup.database.transaction((tx) => dao.create(tx as never, { taskId: setup.taskId, executionSessionId, reviewer }));
  const decision = { decidedByUserId: setup.ownerId, decidedAt: APPROVED_AT, decisionRequestKey: crypto.randomUUID() };
  const setState = (state: string, round = 0) => setup.database.update(taskExecutionReviews).set(state === "accepted" ? { state, round, ...decision } : { state, round });
  return { setup, decisionId, session, criteriaArtifact: criteriaArtifact!, reportArtifact: reportArtifact!, dao, approve, endTurn, createReview, setState };
}
