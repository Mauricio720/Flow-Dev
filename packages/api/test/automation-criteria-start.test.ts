import { afterEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { taskMachines, taskTerminalSessions, tasks } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { automationRows, bindMachine } from "./automation-world-support";
import { directAutomationWorld, directConfig } from "./automation-direct-world-support";
import { seedAutomation } from "./automation-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

type World = Awaited<ReturnType<typeof directAutomationWorld>>;

async function expectUntouched(world: World) {
  expect((await world.criteriaRows()).map((row) => row.status)).toEqual(["pending"]);
  expect(await automationRows(world)).toEqual([]);
  expect(await world.userMessages()).toEqual([]);
}

describe("automation criteria start", () => {
  it("V-08d approves the shown version and keeps one automation and one message for a repeated key", async () => {
    const world = await directAutomationWorld();
    const requestKey = crypto.randomUUID();
    const first = await world.approveAndStart({ requestKey });
    const repeated = await world.approveAndStart({ requestKey });
    expect(first).toMatchObject({ state: "running", stage: "execution" });
    expect(repeated.id).toBe(first.id);
    expect((await world.criteriaRows()).map((row) => [row.status, row.decisionRequestKey])).toEqual([["approved", requestKey]]);
    expect(await automationRows(world)).toHaveLength(1);
    expect(await world.userMessages()).toHaveLength(1);
  });

  it("V-08e refuses a non operator and another machine with the criteria still pending", async () => {
    const world = await directAutomationWorld();
    await world.setup.authorize(world.setup.readerId);
    await bindMachine(world);
    const reader = { userId: world.setup.readerId, sessionId: world.setup.sessionId };
    const input = world.startInput({ config: directConfig, criteria: world.criteriaRef });
    await expect(world.controller.start(reader, input)).rejects.toMatchObject({ reason: "operator_required" });
    await expect(world.controllerOn(NOTEBOOK).start(world.actor, input)).rejects.toMatchObject({ reason: "work_on_other_machine" });
    await expectUntouched(world);
    await world.setup.database.delete(taskMachines).where(eq(taskMachines.taskId, world.setup.taskId));
    expect((await world.approveAndStart()).state).toBe("running");
  });

  it("V-08e keeps the criteria pending on an invalid configuration or an old version", async () => {
    const world = await directAutomationWorld();
    const invalid = { ...directConfig, regression: { ...directConfig.regression, runner: { agent: "claude", model: "retired", effort: "max" } } };
    await expect(world.approveAndStart({ config: invalid })).rejects.toMatchObject({ reason: "choice_invalid", fieldErrors: { field: "regression.runner" } });
    await expect(world.approveAndStart({ criteria: { ...world.criteriaRef, artifactVersion: 2 } })).rejects.toMatchObject({ reason: "criteria_changed" });
    await expect(world.approveAndStart({ criteria: { ...world.criteriaRef, criteriaId: crypto.randomUUID() } })).rejects.toMatchObject({ reason: "criteria_changed" });
    await expectUntouched(world);
  });

  it("V-08e refuses a session that ended or belongs to someone else before approving", async () => {
    const world = await directAutomationWorld();
    const sessions = () => world.setup.database.update(taskTerminalSessions);
    await sessions().set({ status: "ended" }).where(eq(taskTerminalSessions.id, world.session.id));
    await expect(world.approveAndStart()).rejects.toMatchObject({ reason: "session_not_active" });
    await sessions().set({ status: "waiting", userId: world.setup.readerId }).where(eq(taskTerminalSessions.id, world.session.id));
    await expect(world.approveAndStart()).rejects.toMatchObject({ reason: "session_control_denied" });
    await expectUntouched(world);
  });

  it("V-08e refuses an active automation before approving", async () => {
    const world = await directAutomationWorld();
    await seedAutomation(world.setup, { state: "paused", pauseCode: "operator" });
    await expect(world.approveAndStart()).rejects.toMatchObject({ reason: "automation_active" });
    expect((await world.criteriaRows()).map((row) => row.status)).toEqual(["pending"]);
    expect(await world.userMessages()).toEqual([]);
  });

  it("V-08e refuses a request key already used by another work", async () => {
    const world = await directAutomationWorld();
    const [task] = await world.setup.database.select().from(tasks).where(eq(tasks.id, world.setup.taskId));
    const otherId = crypto.randomUUID();
    await world.setup.database.insert(tasks).values({ id: otherId, projectId: task!.projectId, authorUserId: task!.authorUserId, repositoryId: task!.repositoryId, repositoryNodeId: task!.repositoryNodeId, status: "draft_ready", version: 1, title: "Outro" });
    const requestKey = crypto.randomUUID();
    await seedAutomation(world.setup, { taskId: otherId, requestKey });
    await expect(world.approveAndStart({ requestKey })).rejects.toMatchObject({ reason: "request_key_reused" });
    await expectUntouched(world);
  });

  it("V-08f turns the automation on when the same key repeats after only the record failed", async () => {
    const world = await directAutomationWorld();
    const requestKey = crypto.randomUUID();
    vi.spyOn(DrizzleAutomationDao.prototype, "create").mockRejectedValueOnce(new Error("insert failed"));
    await expect(world.approveAndStart({ requestKey })).rejects.toThrow("insert failed");
    expect((await world.criteriaRows()).map((row) => row.status)).toEqual(["approved"]);
    expect((await world.controller.get(world.actor, world.scope)).eligibility).toEqual({ available: true, reason: null });
    await expect(world.approveAndStart()).rejects.toMatchObject({ reason: "criteria_changed" });
    expect((await world.approveAndStart({ requestKey })).state).toBe("running");
    expect(await world.userMessages()).toHaveLength(1);
  });
});
