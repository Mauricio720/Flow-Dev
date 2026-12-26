import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { AutomationSituationReader } from "../src/application/services/automation/automationSituation";
import { DrizzleAutomationSituationDao } from "../src/infra/database/dao/automation/drizzleAutomationSituationDao";
import { taskExecutionReviews, taskManualTestGuides, taskPlanningDecisions, taskPublications, taskReviewCycles, taskRouteSwitches, taskSessionPlanRuns, taskSessionPlans, taskTerminalRequests, taskTerminalSessions } from "../src/infra/database/schema";
import { publishedTask, seedReview } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { automationRow } from "./automation-engine-support";
import { composedStepWorld } from "./automation-composed-step-support";
import { TASK_IDS } from "./automation-world-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function approvedDecision(setup: Awaited<ReturnType<typeof publishedTask>>) {
  await seedReview(setup);
  const [decision] = await setup.database.select().from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, setup.taskId));
  await setup.database.update(taskPlanningDecisions).set({ status: "approved", approvedByUserId: setup.ownerId, approvedAt: new Date() }).where(eq(taskPlanningDecisions.id, decision!.id));
  return decision!;
}

async function seedTerminal(setup: Awaited<ReturnType<typeof publishedTask>>, decisionId: string) {
  await setup.database.insert(taskTerminalSessions).values({ id: setup.sessionId, taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decisionId, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/work/issue", dirty: false, preparedAt: new Date(), status: "running" });
}

const taskSetWith = (...statuses: string[]) => ({ load: async () => ({ folder: "docs/specs/issue", problem: null, tasks: statuses.map((status) => ({ status })) }) as never });

function reader(setup: Awaited<ReturnType<typeof publishedTask>>, taskSets = { load: async () => null }) {
  return new AutomationSituationReader(new DrizzleAutomationSituationDao(setup.database), { current: async () => "tree-current" }, taskSets);
}

describe("automation situation reader", () => {
  it("reads the plan route, completed stages, publication, regression code and a queued manual guide", async () => {
    const setup = await publishedTask();
    const decision = await approvedDecision(setup);
    await seedTerminal(setup, decision.id);
    const [plan] = await setup.database.insert(taskSessionPlans).values({ taskId: setup.taskId, tasksFolder: "docs/specs/issue", manifestVersion: 1, updatedBy: setup.ownerId }).returning();
    await setup.database.insert(taskSessionPlanRuns).values({ planId: plan!.id, hostId: "host-test", startedBy: setup.ownerId, state: "completed", requestKey: crypto.randomUUID() });
    const base = { taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/issue", partial: false, basis: "tasks", criteriaId: null };
    const [review] = await setup.database.insert(taskReviewCycles).values({ ...base, kind: "review", state: "accepted", startedAt: new Date("2026-01-01T01:00:00Z"), endedAt: new Date("2026-01-01T02:00:00Z") } as never).returning();
    await setup.database.insert(taskReviewCycles).values({ ...base, requestKey: crypto.randomUUID(), kind: "qa", state: "approved", stepRole: "qa", startedAt: new Date("2026-01-01T02:01:00Z"), endedAt: new Date("2026-01-01T03:00:00Z") } as never);
    await setup.database.insert(taskReviewCycles).values({ ...base, requestKey: crypto.randomUUID(), kind: "regression", state: "approved", stepRole: "regression", codeTree: "tree-current" } as never);
    await setup.database.insert(taskPublications).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), agent: "codex", model: "gpt-5-codex", effort: "high", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state: "opened", prUrl: "https://github.com/acme/private/pull/41" });
    await setup.database.insert(taskManualTestGuides).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", trigger: "tasks_completed", actorId: setup.ownerId, agent: "codex", model: "gpt-5-codex", effort: "high", state: "queued" });
    const state = await reader(setup).read({ taskId: setup.taskId, projectId: setup.project.id });
    expect(state).toMatchObject({ route: "plan", busy: true, review: { state: "accepted", round: 1 }, qa: { state: "approved" }, regression: { state: "approved", code: "current" }, publication: { state: "opened", prUrl: "https://github.com/acme/private/pull/41" } });
    expect(review).toBeDefined();
  });

  it("takes plan completion from the task set, even without a plan run", async () => {
    const setup = await publishedTask();
    await approvedDecision(setup);
    const input = { taskId: setup.taskId, projectId: setup.project.id };
    const completed = await reader(setup, taskSetWith("completed", "completed")).read(input);
    const open = await reader(setup, taskSetWith("completed", "pending")).read(input);
    expect(completed.execution).toMatchObject({ state: "idle", tasksComplete: true, planRunning: false });
    expect(open.execution.tasksComplete).toBe(false);
  });

  it("reads direct execution after a confirmed route switch and exposes the pending question session", async () => {
    const setup = await publishedTask();
    const decision = await approvedDecision(setup);
    await seedTerminal(setup, decision.id);
    await setup.database.insert(taskRouteSwitches).values({ taskId: setup.taskId, planningDecisionId: decision.id, sessionId: setup.sessionId, fromRoute: "tech_spec", toRoute: "direct_execution", summary: "Execução direta", reasons: ["Pequena"], status: "confirmed", decidedByUserId: setup.ownerId, decidedAt: new Date(), decisionRequestKey: crypto.randomUUID() });
    await setup.database.insert(taskExecutionReviews).values({ taskId: setup.taskId, executionSessionId: setup.sessionId, reviewerMode: "same", state: "implementing" });
    await setup.database.insert(taskTerminalRequests).values({ sessionId: setup.sessionId, kind: "question", toolUseId: "question-1", payload: { question: "Qual regra?" } });
    const state = await reader(setup).read({ taskId: setup.taskId, projectId: setup.project.id });
    expect(state).toMatchObject({ route: "direct", busy: true, needsAnswer: true, sessionId: setup.sessionId, execution: { state: "implementing", sessionId: setup.sessionId } });
  });

  it("names the task left out of the plan when the run ended with it open", async () => {
    const statuses = Object.fromEntries(TASK_IDS.slice(0, 3).map((id) => [id, "completed"]));
    const world = await composedStepWorld({ stage: "execution" }, { statuses, items: [{ taskIds: TASK_IDS.slice(0, 3) }] });
    const [plan] = await world.setup.database.select().from(taskSessionPlans);
    await world.setup.database.insert(taskSessionPlanRuns).values({ planId: plan!.id, hostId: "host-test", startedBy: world.setup.ownerId, state: "completed", requestKey: crypto.randomUUID() });
    await world.step.run();
    expect(await automationRow(world)).toMatchObject({ state: "paused", pauseCode: "work_changed", pauseReason: "Distribua todas as tarefas nas sessões do plano. Falta: 04." });
  });
});
