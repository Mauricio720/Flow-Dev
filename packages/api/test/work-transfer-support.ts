import { eq, sql } from "drizzle-orm";
import { taskManualTestGuides, taskMachines, taskPlanningDecisions, taskPublications, taskReviewCycles, taskSessionPlanRuns, taskSessionPlans, taskTerminalMessages, terminalSessionHosts } from "../src/infra/database/schema";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { insertFlowDevSession } from "./session-interaction-support";
import { approvedWork } from "./terminal-support";
import { CASA } from "./two-machines-support";

const AGENT = { agent: "claude", model: "opus", effort: "max" } as const;
const CYCLE_AGENTS = { reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "claude", executorModel: "opus", executorEffort: "max" };

export type TransferWorld = Awaited<ReturnType<typeof transferWorld>>;

export async function transferWorld() {
  const setup = await approvedWork();
  const { database, taskId, ownerId } = setup;
  const projectId = setup.project.id;
  const [decision] = await database.select().from(taskPlanningDecisions);
  await database.insert(taskMachines).values({ taskId, hostId: CASA, assignedBy: ownerId });
  await new DrizzleSessionHostDao(database).beat({ hostId: CASA, workerId: "casa-worker", heartbeatAt: new Date() });
  const owned = { taskId, projectId, hostId: CASA, startedBy: ownerId };
  const session = (overrides: Record<string, unknown> = {}) => insertFlowDevSession(setup, decision!.id, { hostId: CASA, ...overrides });
  const queuedMessage = (sessionId: string) => database.insert(taskTerminalMessages).values({ sessionId, role: "user", content: "continue", requestKey: crypto.randomUUID() });
  const plan = async (state: string, overrides: Record<string, unknown> = {}) => {
    const [stored] = await database.insert(taskSessionPlans).values({ taskId, tasksFolder: "docs/specs/login", manifestVersion: 1, updatedBy: ownerId }).returning();
    const [run] = await database.insert(taskSessionPlanRuns).values({ planId: stored!.id, hostId: CASA, startedBy: ownerId, state, requestKey: crypto.randomUUID(), ...overrides }).returning();
    return run!;
  };
  const cycle = async (overrides: Record<string, unknown> = {}) => (await database.insert(taskReviewCycles).values({ ...owned, ...CYCLE_AGENTS, requestKey: crypto.randomUUID(), tasksFolder: "docs/specs/login", partial: false, ...overrides }).returning())[0]!;
  const publication = async (overrides: Record<string, unknown> = {}) => (await database.insert(taskPublications).values({ ...owned, ...AGENT, requestKey: crypto.randomUUID(), branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", ...overrides }).returning())[0]!;
  const guide = async (state: string) => (await database.insert(taskManualTestGuides).values({ taskId, projectId, hostId: CASA, actorId: ownerId, ...AGENT, trigger: "tasks_completed", state }).returning())[0]!;
  const silentFor = (seconds: number) => database.update(terminalSessionHosts).set({ lastSeenAt: sql`now() - make_interval(secs => ${seconds})` }).where(eq(terminalSessionHosts.hostId, CASA));
  return { setup, decisionId: decision!.id, session, queuedMessage, plan, cycle, publication, guide, silentFor };
}
