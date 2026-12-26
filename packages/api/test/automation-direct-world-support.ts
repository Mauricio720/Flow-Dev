import { eq } from "drizzle-orm";
import { taskAcceptanceCriteria, taskArtifactVersions, taskArtifacts, taskExecutionReviews, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { controllers, HOME_MACHINE, worldConfig } from "./automation-world-support";
import { approveReplan } from "./criteria-support";
import { readySetup } from "./terminal-open-support";
import { sessionValues } from "./terminal-tracking-support";

export const directConfig = { ...worldConfig, review: null };
const CRITERIA_PATH = "docs/specs/login/criterios.md";
type Options = { reviewer?: boolean; criteria?: boolean; session?: Record<string, unknown> };

export async function directAutomationWorld(options: Options = {}) {
  const world = await readySetup();
  const { database, taskId } = world.setup;
  const decisionId = await approveReplan(world.setup, new Date());
  const [session] = await database.insert(taskTerminalSessions).values(sessionValues(world.setup, decisionId, { route: "direct_execution", status: "waiting", runtime: "flow_dev", checkoutPath: world.clone, hostId: HOME_MACHINE, ...options.session })).returning();
  if (options.reviewer !== false) await database.insert(taskExecutionReviews).values({ taskId, executionSessionId: session!.id, reviewerMode: "same" });
  const criteria = options.criteria === false ? null : await seedPendingCriteria(world, { decisionId, sessionId: session!.id });
  const shared = controllers(world);
  const criteriaRef = { criteriaId: criteria?.id ?? "", artifactVersion: 1 };
  const approveAndStart = (overrides: Record<string, unknown> = {}) => shared.start({ config: directConfig, criteria: criteriaRef, ...overrides });
  const criteriaRows = () => database.select().from(taskAcceptanceCriteria).where(eq(taskAcceptanceCriteria.taskId, taskId));
  const userMessages = () => database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, session!.id));
  return { ...world, ...shared, session: session!, criteriaRef, approveAndStart, criteriaRows, userMessages };
}

async function seedPendingCriteria(world: Awaited<ReturnType<typeof readySetup>>, links: { decisionId: string; sessionId: string }) {
  const { database, taskId, project } = world.setup;
  const [artifact] = await database.insert(taskArtifacts).values({ taskId, projectId: project.id, relativePath: CRITERIA_PATH, latestVersion: 1 }).returning();
  await database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, skill: "direct-executor", content: "# Critérios", sha256: "c".repeat(64), byteSize: 11, trigger: "stop" });
  const [criteria] = await database.insert(taskAcceptanceCriteria).values({ taskId, planningDecisionId: links.decisionId, sessionId: links.sessionId, path: CRITERIA_PATH, artifactId: artifact!.id, artifactVersion: 1, status: "pending" }).returning();
  return criteria!;
}
