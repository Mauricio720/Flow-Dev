import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { taskAutomations, taskAutomationEvents } from "../src/infra/database/schema";
import { automationSupport, seedAutomation } from "./automation-support";

let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

describe("automation DAO", () => {
  it("reads the frozen stage limit only while automation is active", async () => {
    const { setup } = await automationSupport(); close = async () => { const { closeTaskFixture } = await import("./task-api-support"); await closeTaskFixture(); };
    const row = await seedAutomation(setup); const dao = new DrizzleAutomationDao(setup.database);
    expect(await dao.roundLimitFor(setup.taskId)).toBe(3);
    await setup.database.update(taskAutomations).set({ config: { ...row.config, roundLimit: 8 }, state: "paused", pauseCode: "operator" }).where(eq(taskAutomations.id, row.id));
    expect(await dao.roundLimitFor(setup.taskId)).toBe(3);
    await setup.database.update(taskAutomations).set({ state: "completed", pauseCode: null }).where(eq(taskAutomations.id, row.id));
    expect(await dao.roundLimitFor(setup.taskId)).toBeNull();
  });

  it("uses expected revision and writes the matching event atomically", async () => {
    const { setup } = await automationSupport(); close = async () => { const { closeTaskFixture } = await import("./task-api-support"); await closeTaskFixture(); };
    const row = await seedAutomation(setup); const dao = new DrizzleAutomationDao(setup.database);
    expect(await dao.transition({ id: row.id, revision: 9, next: { sequence: 4 }, event: { kind: "retried", stage: "review" } })).toBeNull();
    expect(await setup.database.select().from(taskAutomationEvents)).toEqual([]);
    const changed = await dao.transition({ id: row.id, revision: 1, next: { sequence: 4 }, event: { kind: "retried", stage: "review", detail: "tentativa" } });
    expect(changed).toMatchObject({ revision: 2, sequence: 4 });
    expect(await dao.events(row.id)).toMatchObject([{ kind: "retried", detail: "tentativa" }]);
  });

  it("allows only one active create and rejects invalid stored configuration", async () => {
    const { setup } = await automationSupport(); close = async () => { const { closeTaskFixture } = await import("./task-api-support"); await closeTaskFixture(); };
    const values = { taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, state: "running" as const, stage: "review" as const, config: (await import("./automation-support")).automationConfig, stageRules: { roundLimit: 3, acceptCaveats: false }, requestKey: crypto.randomUUID() };
    const dao = new DrizzleAutomationDao(setup.database);
    const results = await Promise.allSettled([dao.create(values), dao.create({ ...values, requestKey: crypto.randomUUID() })]);
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    const [row] = await setup.database.select().from(taskAutomations);
    await setup.database.update(taskAutomations).set({ config: { roundLimit: -1 } as never }).where(eq(taskAutomations.id, row!.id));
    await expect(dao.findLatest(setup.taskId)).rejects.toMatchObject({ reason: "invalid_stored_content" });
  });
});
