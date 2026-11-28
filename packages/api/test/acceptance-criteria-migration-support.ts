import { taskAcceptanceCriteria, taskReviewCycles, taskRouteSwitches, taskTerminalSessions } from "../src/infra/database/schema";
import { artifactWorld, sessionValues } from "./terminal-tracking-support";

export const CRITERIA_PATH = "docs/specs/login-sem-senha/criterios.md";
export const DECIDED_AT = new Date("2026-11-27T14:05:00Z");

export async function violated(operation: Promise<unknown>) {
  try {
    await operation;
    return null;
  } catch (error) {
    return (error as { cause?: { constraint_name?: string } }).cause?.constraint_name ?? "other";
  }
}

export async function criteriaWorld() {
  const { setup, session, decisionId, artifact } = await artifactWorld();
  const base = { taskId: setup.taskId, planningDecisionId: decisionId, sessionId: session.id, path: CRITERIA_PATH, artifactId: artifact.id, artifactVersion: 1 };
  const insert = (overrides: Record<string, unknown> = {}) => setup.database.insert(taskAcceptanceCriteria).values({ ...base, ...overrides } as never).returning();
  const decided = (status: string, overrides: Record<string, unknown> = {}) => ({ status, decidedByUserId: setup.ownerId, decidedAt: DECIDED_AT, decisionRequestKey: crypto.randomUUID(), ...overrides });
  const newSession = async () => (await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId)).returning())[0]!.id;
  const cycle = (overrides: Record<string, unknown> = {}) => setup.database.insert(taskReviewCycles).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/test", partial: false, state: "approved", ...overrides } as never).returning();
  const routeSwitch = (overrides: Record<string, unknown> = {}) => setup.database.insert(taskRouteSwitches).values({ taskId: setup.taskId, planningDecisionId: decisionId, sessionId: session.id, fromRoute: "prd", toRoute: "direct_execution", summary: "Resumo", reasons: ["Motivo"], ...overrides } as never).returning();
  return { setup, insert, decided, newSession, cycle, routeSwitch };
}
