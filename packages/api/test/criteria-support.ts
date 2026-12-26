import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { eq } from "drizzle-orm";
import { CriteriaService } from "../src/application/services/terminal/criteriaService";
import type { SessionLog, SessionLogFields } from "../src/application/services/terminal/sessionLog";
import { DrizzleCriteriaDao } from "../src/infra/database/dao/terminal/drizzleCriteriaDao";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { taskPlanningDecisions, taskTerminalMessages, taskTerminalSessions, tasks, users } from "../src/infra/database/schema";
import { createTerminalEventController } from "../src/infra/terminalEventComposition";
import { ATTEMPT_ID, REVIEW_ASSESSMENT, seedPlanOperation, type PlanningSetup } from "./planning-support";
import { temporaryFolder } from "./terminal-support";
import { sessionValues, world } from "./terminal-tracking-support";

export const CRITERIA_PATH = "docs/specs/login-sem-senha/criterios.md";
export const CRITERIA_V1 = "# Critérios de aceite\n\n- CA-01 Login por link.\n";
export const PROPOSED_AT = new Date("2026-11-27T14:00:00Z");
const REPLAN_OPERATION_ID = "00000000-0000-4000-8000-0000000000c1";

export async function writeCriteria(checkout: string, content: string, path = CRITERIA_PATH) {
  await mkdir(dirname(join(checkout, path)), { recursive: true });
  await writeFile(join(checkout, path), content);
}

export async function criteriaServiceWorld(sessionOverrides: Record<string, unknown> = {}) {
  const { setup, decisionId } = await world();
  await setup.database.update(tasks).set({ planningDecisionId: decisionId }).where(eq(tasks.id, setup.taskId));
  await setup.database.update(users).set({ displayName: "Ana" }).where(eq(users.id, setup.ownerId));
  const checkout = await temporaryFolder("flow-criteria-");
  const newSession = async (overrides: Record<string, unknown> = {}) => (await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { route: "direct_execution", status: "waiting", checkoutPath: checkout, ...sessionOverrides, ...overrides })).returning())[0]!;
  const session = await newSession();
  const entries: Array<{ event: string; fields: SessionLogFields }> = [];
  const log: SessionLog = { info: (event, fields = {}) => entries.push({ event, fields }), error: (event, fields = {}) => entries.push({ event, fields }) };
  const events = createTerminalEventController(setup.database);
  const capture = (sessionId: string, path: string) => events.capture(sessionId, "stop", [{ path, skill: "direct-executor" }]);
  const dao = new DrizzleCriteriaDao(setup.database);
  const service = new CriteriaService({ criteria: dao, messages: new DrizzleSessionMessageDao(setup.database), capture, log, now: () => PROPOSED_AT });
  const propose = (sessionId = session.id, path = CRITERIA_PATH, assistantMessageId: string = crypto.randomUUID()) => service.propose({ sessionId, assistantMessageId, block: { valid: true, path } });
  const messages = (sessionId = session.id) => setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, sessionId));
  return { setup, decisionId, checkout, session, newSession, entries, service, dao, propose, messages, capture };
}

export async function approveReplan(setup: PlanningSetup, createdAt = new Date("2026-11-27T15:00:00Z")) {
  await seedPlanOperation(setup, "succeeded", REPLAN_OPERATION_ID, "review");
  const [decision] = await setup.database.insert(taskPlanningDecisions).values({ ...REVIEW_ASSESSMENT, recommendedRoute: "direct_execution", selectedRoute: "direct_execution", taskId: setup.taskId, publicationAttemptId: ATTEMPT_ID, operationId: REPLAN_OPERATION_ID, executionId: crypto.randomUUID(), createdAt } as never).returning();
  await setup.database.update(taskPlanningDecisions).set({ status: "approved", approvedByUserId: setup.ownerId, approvedAt: new Date("2026-11-27T15:01:00Z") }).where(eq(taskPlanningDecisions.id, decision!.id));
  await setup.database.update(tasks).set({ planningStatus: "approved", planningDecisionId: decision!.id }).where(eq(tasks.id, setup.taskId));
  return decision!.id;
}
