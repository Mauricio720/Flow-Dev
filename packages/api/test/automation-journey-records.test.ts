import { afterEach, describe, expect, it, vi } from "vitest";
import { taskAutomationEvents, taskPublications } from "../src/infra/database/schema";
import { composedStepWorld, seedStageCycle } from "./automation-composed-step-support";
import { automationRow, historyOf, pauseNotices } from "./automation-engine-support";
import { HOME_MACHINE, worldConfig } from "./automation-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

describe("automation journey records", () => {
  it("V-03e records automation acceptance with a sequence and no human actor", async () => {
    const world = await composedStepWorld({ stage: "review" });
    await seedStageCycle(world, { state: "approved", endedAt: new Date() });
    await world.step.run();
    expect(await historyOf(world)).toEqual([{ kind: "accepted", stage: "review", round: 1 }]);
    const events = await world.setup.database.select().from(taskAutomationEvents);
    expect(events.map((event) => event.actorId)).toEqual([null]);
    expect(await automationRow(world)).toMatchObject({ sequence: 1 });
    expect((await world.cycles())[0]).toMatchObject({ pendingAction: "accept" });
  });
});

const EVENTS = ["started", "stage_started", "requested", "retried", "paused", "resumed", "updated", "cancelled", "completed"].map((name) => `automation.${name}`);
const SECRET = "SEGREDO do relatório, do prompt e da conta pessoal";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation structured logs", () => {
  it("V-03e logs every automation event with stage, round, code and duration, and no sensitive content", async () => {
    const written = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await composedStepWorld(null);
    const entries = () => [...written.mock.calls.filter(([prefix]) => prefix === "[automation]").map(([, json]) => JSON.parse(String(json))), ...world.log.entries.filter((entry) => entry.event.startsWith("automation.")).map((entry) => entry.fields)];
    const revision = async () => (await automationRow(world)).revision;
    const latest = async () => (await world.cycles())[0]!;
    const settle = async (change: Parameters<typeof world.changeCycle>[1]) => world.changeCycle((await latest()).id, { pendingAction: null, pendingBy: null, pendingAt: null, ...change });
    await world.start();
    await world.step.run();
    await settle({ state: "approved", endedAt: new Date() });
    await world.step.run();
    await settle({ state: "accepted" });
    await world.step.run();
    await settle({ state: "failed", failure: SECRET, updatedAt: new Date() });
    await world.step.run();
    await settle({ state: "failed", failure: SECRET, updatedAt: new Date() });
    await world.step.run();
    await world.resume();
    await world.controller.update(world.actor, { ...world.scope, revision: await revision(), config: { ...worldConfig, roundLimit: 4 } });
    await world.controller.pause(world.actor, { ...world.scope, revision: await revision() });
    expect(await pauseNotices(world)).toHaveLength(1);
    await world.controller.cancel(world.actor, { ...world.scope, revision: await revision() });
    await world.start();
    const published = { taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: HOME_MACHINE, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "max", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state: "opened", prUrl: "https://github.com/acme/private/pull/7", finishedAt: new Date(), report: SECRET };
    await world.setup.database.insert(taskPublications).values(published);
    await world.step.run();
    expect(new Set(entries().map((entry) => entry.event))).toEqual(new Set(EVENTS));
    for (const entry of entries()) expect(Object.keys(entry).sort()).toEqual(["automationId", "code", "durationMs", "event", "round", "stage", "taskId"]);
    expect(entries().find((entry) => entry.event === "automation.retried")).toMatchObject({ stage: "regression", round: 1, code: "retry", durationMs: expect.any(Number) });
    expect((await historyOf(world)).filter((event) => event.kind === "retried")).toEqual([{ kind: "retried", stage: "regression", round: 1 }]);
    expect(JSON.stringify([entries(), world.log.entries])).not.toContain("SEGREDO");
  });
});
