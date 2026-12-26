import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { automationEligibility } from "../src/application/services/automation/automationEligibility";
import type { AutomationSituation } from "../src/application/services/automation/automationSituationTypes";
import { taskErrorMessage } from "../src/application/services/tasks/taskErrorMessage";
import { WORK_CLOSED_MESSAGE } from "../src/application/services/worktrees/worktreeErrorCatalog";
import { taskAcceptanceCriteria, taskPublications, taskWorktreeChoices, tasks } from "../src/infra/database/schema";
import { readyWork } from "./automation-support";
import { automationRows, automationWorld, bindMachine, type AutomationWorld } from "./automation-world-support";
import { directAutomationWorld, directConfig } from "./automation-direct-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";

const SITUATION: AutomationSituation = { route: "plan", busy: false, needsAnswer: false, sessionId: null, execution: { state: "idle", tasksComplete: false, planRunning: false, verdict: null, sessionId: null, sessionStatus: null, failure: null, pauseReason: null, usageLimited: null, pauseCode: null, endedByOperator: false, startedAt: null, endedAt: null }, review: null, qa: null, regression: null, publication: null };
const PLANNING_MESSAGE = "Aprove o planejamento antes de automatizar.";
const OPENED_MESSAGE = "A PR já está aberta.";
const CRITERIA_MESSAGE = "Aprove os critérios de aceite antes de automatizar.";
const REVIEWER_MESSAGE = "A última sessão de execução não tem revisor gravado. Abra uma sessão nova.";

describe("automation eligibility", () => {
  it("allows a quiet work item with no opened publication", () => { expect(automationEligibility(SITUATION, readyWork)).toEqual({ available: true, reason: null }); });
  it("reports an opened publication as a blocker", () => { expect(automationEligibility({ ...SITUATION, publication: { state: "opened", prUrl: "https://github.com/acme/repo/pull/1", failure: null } }, readyWork)).toEqual({ available: false, reason: OPENED_MESSAGE }); });
});

async function expectBlocked(world: Pick<AutomationWorld, "setup" | "controller" | "actor" | "scope">, reason: string, start: () => Promise<unknown>) {
  expect((await world.controller.get(world.actor, world.scope)).eligibility).toEqual({ available: false, reason });
  await expect(start()).rejects.toMatchObject({ reason: "automation_unavailable", fieldErrors: { message: reason } });
  expect(await automationRows(world)).toEqual([]);
}

function publication(world: AutomationWorld, state: "opened" | "blocked", startedAt: string) {
  const outcome = state === "opened" ? { prUrl: "https://github.com/acme/private/pull/7" } : { reason: "gh indisponível" };
  return world.setup.database.insert(taskPublications).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: "host-test", startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "max", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state, startedAt: new Date(startedAt), finishedAt: new Date(startedAt), revision: 2, ...outcome });
}

describe("automation eligibility against the real work", () => {
  afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

  it("V-02g blocks a planning that is no longer approved", async () => {
    const world = await automationWorld();
    await world.setup.database.update(tasks).set({ planningStatus: "review" }).where(eq(tasks.id, world.setup.taskId));
    await expectBlocked(world, PLANNING_MESSAGE, () => world.start());
  });

  it("V-02g blocks a closed local work", async () => {
    const world = await automationWorld();
    await world.setup.database.update(taskWorktreeChoices).set({ removedAt: new Date() }).where(eq(taskWorktreeChoices.taskId, world.setup.taskId));
    await expectBlocked(world, WORK_CLOSED_MESSAGE, () => world.start());
  });

  it.each([["the latest publication", ["opened"]], ["an older publication behind a blocked one", ["opened", "blocked"]]] as const)("V-02g blocks a pull request opened by %s", async (_name, states) => {
    const world = await automationWorld();
    for (const [index, state] of states.entries()) await publication(world, state, `2026-11-2${index}T10:00:00Z`);
    await expectBlocked(world, OPENED_MESSAGE, () => world.start());
  });

  it("V-02g keeps a blocked publication without a pull request eligible", async () => {
    const world = await automationWorld();
    await publication(world, "blocked", "2026-11-20T10:00:00Z");
    expect((await world.controller.get(world.actor, world.scope)).eligibility).toEqual({ available: true, reason: null });
  });

  it("V-02g blocks while the session service is offline", async () => {
    const world = await automationWorld({ serviceRunning: false });
    await expectBlocked(world, taskErrorMessage("session_service_offline"), () => world.start());
  });

  it("V-02g names the other machine that holds the work", async () => {
    const world = await automationWorld();
    await bindMachine(world, NOTEBOOK);
    expect((await world.controller.get(world.actor, world.scope)).eligibility).toEqual({ available: false, reason: taskErrorMessage("work_on_other_machine", { machine: "notebook" }) });
  });

  it("V-02g blocks direct execution without a recorded reviewer", async () => {
    const world = await directAutomationWorld({ reviewer: false });
    await expectBlocked(world, REVIEWER_MESSAGE, () => world.approveAndStart());
    expect((await world.criteriaRows()).map((row) => row.status)).toEqual(["pending"]);
  });

  it("V-02g blocks direct execution without approved or proposed criteria", async () => {
    const world = await directAutomationWorld({ criteria: false });
    await expectBlocked(world, CRITERIA_MESSAGE, () => world.start({ config: directConfig }));
  });

  it("V-02g offers approve and automate for pending criteria but refuses a start without them", async () => {
    const world = await directAutomationWorld();
    expect((await world.controller.get(world.actor, world.scope)).eligibility).toEqual({ available: true, reason: null });
    expect((await world.controller.get(world.actor, world.scope)).requiresCriteriaApproval).toBe(true);
    await expect(world.start({ config: directConfig })).rejects.toMatchObject({ reason: "automation_unavailable", fieldErrors: { message: CRITERIA_MESSAGE } });
    expect(await automationRows(world)).toEqual([]);
  });

  it("V-02g offers the general action again once the criteria are approved", async () => {
    const world = await directAutomationWorld();
    await world.setup.database.update(taskAcceptanceCriteria).set({ status: "approved", decidedByUserId: world.setup.ownerId, decisionRequestKey: crypto.randomUUID(), decidedAt: new Date() });
    expect(await world.controller.get(world.actor, world.scope)).toMatchObject({ eligibility: { available: true, reason: null }, requiresCriteriaApproval: false });
    expect((await world.start({ config: directConfig })).state).toBe("running");
  });
});
