import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { taskManualTestGuides, taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

describe("manual test guide DAO", () => {
  it("inserts a generation, attaches its session, and rejects a second active generation", async () => {
    const { setup, decisionId } = await world();
    const dao = new DrizzleManualTestGuideDao(setup.database);
    const guide = await dao.insert(input(setup, "generating"));
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId)).returning();
    expect(await dao.attachSession({ id: guide!.id, sessionId: session!.id, revision: guide!.revision })).toBe(true);
    await expect(dao.findLatest(setup.taskId)).resolves.toMatchObject({ id: guide!.id, state: "generating", sessionId: session!.id, revision: 2 });
    await expect(dao.insert(input(setup, "generating"))).resolves.toBeNull();
  });

  it("finishes ready with content and rejects a stale completion revision", async () => {
    const { setup } = await world();
    const dao = new DrizzleManualTestGuideDao(setup.database);
    const guide = await dao.insert(input(setup, "generating"));
    const prepare = { url: "http://localhost:3000", steps: ["pnpm dev"] };
    expect(await dao.finishReady({ id: guide!.id, content: "# Teste manual", prepare, revision: guide!.revision })).toBe(true);
    const ready = await dao.findLatestReady(setup.taskId);
    expect(ready).toMatchObject({ state: "ready", content: "# Teste manual", prepareSteps: prepare, revision: 2 });
    expect(ready!.finishedAt).toBeInstanceOf(Date);
    expect(await dao.finishFailed({ id: guide!.id, reason: "stale", revision: guide!.revision })).toBe(false);
    await expect(dao.findLatest(setup.taskId)).resolves.toMatchObject({ state: "ready", reason: null });
  });

  it("returns the oldest guide as the first choice and orders latest reads", async () => {
    const { setup } = await world();
    const dao = new DrizzleManualTestGuideDao(setup.database);
    const first = await dao.insert(input(setup, "failed", { agent: "claude", model: "opus", effort: "high" }));
    const second = await dao.insert(input(setup, "failed", { agent: "codex", model: "gpt-5", effort: "medium" }));
    await setup.database.update(taskManualTestGuides).set({ createdAt: new Date("2026-01-01T00:00:00.000Z") }).where(eq(taskManualTestGuides.id, first!.id));
    await setup.database.update(taskManualTestGuides).set({ createdAt: new Date("2026-02-01T00:00:00.000Z") }).where(eq(taskManualTestGuides.id, second!.id));
    await expect(dao.findFirst(setup.taskId)).resolves.toMatchObject({ id: first!.id, agent: "claude", model: "opus", effort: "high" });
    await expect(dao.findLatest(setup.taskId)).resolves.toMatchObject({ id: second!.id });
  });

  it("promotes the queued guide after the active guide finishes, once only", async () => {
    const { setup } = await world();
    const dao = new DrizzleManualTestGuideDao(setup.database);
    const active = await dao.insert(input(setup, "generating"));
    const queued = await dao.insert(input(setup, "queued"));
    expect(await dao.finishReady({ id: active!.id, content: "# Teste", prepare: null, revision: active!.revision })).toBe(true);
    await expect(dao.promoteQueued(setup.taskId)).resolves.toMatchObject({ id: queued!.id, state: "generating", revision: 2, startedAt: expect.any(Date) });
    await expect(dao.promoteQueued(setup.taskId)).resolves.toBeNull();
  });

  it("leaves a queued guide unchanged while another generation is active", async () => {
    const { setup } = await world();
    const dao = new DrizzleManualTestGuideDao(setup.database);
    await dao.insert(input(setup, "generating"));
    const queued = await dao.insert(input(setup, "queued"));
    await expect(dao.promoteQueued(setup.taskId)).resolves.toBeNull();
    await expect(dao.findLatest(setup.taskId)).resolves.toMatchObject({ id: queued!.id, state: "queued", revision: 1, startedAt: null });
  });
});

function input(setup: Awaited<ReturnType<typeof world>>["setup"], state: "queued" | "generating" | "ready" | "failed", overrides: Partial<{ agent: string; model: string; effort: string }> = {}) {
  return { taskId: setup.taskId, projectId: setup.project.id, hostId: "host", trigger: "tasks_completed" as const, sourceSessionId: null, sourceCycleId: null, actorId: setup.ownerId, agent: "claude", model: "opus", effort: "high", state, ...overrides };
}
