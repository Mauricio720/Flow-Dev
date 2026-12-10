import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { taskManualTestGuides, taskTerminalSessions } from "../src/infra/database/schema";
import { ScriptedSessionRuntime } from "../src/infra/terminal/scriptedSessionRuntime";
import { ManualTestGuideService } from "../src/application/services/manual-test/manualTestGuideService";
import { ManualTestLog } from "../src/application/services/manual-test/manualTestLog";
import type { SessionLog } from "../src/application/services/terminal/sessionLog";
import type { LaunchInput } from "../src/application/services/terminal/launchSessionInput";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";

let activeWorld: Awaited<ReturnType<typeof serviceWorld>> | undefined;

afterEach(async () => {
  for (const sessionId of activeWorld?.runtime.runners.keys() ?? []) await activeWorld.runtime.runnerOf(sessionId).close();
  await closeTaskFixture();
  activeWorld = undefined;
});

describe("ManualTestGuideService", () => {
  it("launches a manual_test session with the origin choice and stores its session id", async () => {
    const setup = await serviceWorld();
    activeWorld = setup;
    const result = await setup.service.request(request(setup));
    const guide = await setup.guides.findLatest(setup.setup.taskId);
    const [session] = await setup.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, guide!.sessionId!));
    expect(result).toMatchObject({ guideId: guide!.id, queued: false });
    expect(guide).toMatchObject({ state: "generating", agent: "claude", model: "opus", effort: "high", sessionId: expect.any(String) });
    expect(setup.launches[0]).toMatchObject({ purpose: "manual_test", choice: { agent: "claude", model: "opus", effort: "high" }, prompt: expect.stringContaining("/flow-dev:manual-test-guide") });
    expect(setup.runtime.starts[0]).toMatchObject({ purpose: "manual_test", model: "opus", effort: "high" });
    expect(session).toMatchObject({ purpose: "manual_test", agent: "claude", model: "opus", effort: "high" });
  });

  it("reuses the first guide choice for subsequent generations", async () => {
    const setup = await serviceWorld();
    activeWorld = setup;
    const firstResult = await setup.service.request(request(setup));
    const first = await setup.guides.findLatest(setup.setup.taskId);
    await setup.guides.finishReady({ id: first!.id, content: "# Pronto", prepare: null, revision: first!.revision });
    const secondSource = await setup.setup.database.insert(taskTerminalSessions).values(sessionValues(setup.setup, setup.decisionId, { agent: "codex", model: "gpt-5", effort: "medium" })).returning();
    const secondResult = await setup.service.request(request(setup, secondSource![0]!.id));
    const latest = await setup.guides.findLatest(setup.setup.taskId);
    expect(firstResult?.queued).toBe(false);
    expect(secondResult?.queued).toBe(false);
    expect(latest).toMatchObject({ state: "generating", agent: "claude", model: "opus", effort: "high" });
  });

  it("queues one follow-up, rejects another, and marks a failed launch", async () => {
    const setup = await serviceWorld();
    activeWorld = setup;
    await setup.service.request(request(setup));
    const queued = await setup.service.request(request(setup));
    const third = await setup.service.request(request(setup));
    const queue = await setup.setup.database.select().from(taskManualTestGuides).where(eq(taskManualTestGuides.taskId, setup.setup.taskId));
    expect(queued).toMatchObject({ queued: true });
    expect(third).toBeNull();
    expect(setup.launches).toHaveLength(1);
    expect(queue.map((guide) => guide.state).sort()).toEqual(["generating", "queued"]);
  });

  it("records a launch failure on the generation", async () => {
    const setup = await serviceWorld("runtime indisponível");
    activeWorld = setup;
    const result = await setup.service.request(request(setup));
    await expect(setup.guides.findLatest(setup.setup.taskId)).resolves.toMatchObject({ id: result!.guideId, state: "failed", reason: "runtime indisponível" });
    expect(setup.events).toContain("manual_test.finished");
  });
});

function request(setup: Awaited<ReturnType<typeof serviceWorld>>, sourceSessionId = setup.source.id) {
  return { taskId: setup.setup.taskId, projectId: setup.setup.project.id, hostId: "host-manual-test", trigger: "tasks_completed" as const, sourceSessionId };
}

async function serviceWorld(launchFailure?: string) {
  const setup = await world();
  const source = await setup.setup.database.insert(taskTerminalSessions).values(sessionValues(setup.setup, setup.decisionId, { agent: "claude", model: "opus", effort: "high" })).returning();
  const guides = new DrizzleManualTestGuideDao(setup.setup.database);
  const runtime = new ScriptedSessionRuntime({ script: [{ kind: "wait_message" }] });
  const launches: Record<string, unknown>[] = [];
  const events: string[] = [];
  const logger: SessionLog = { info: (event) => events.push(event), error: (event) => events.push(event) };
  const launcher = { async launch(input: Extract<LaunchInput, { purpose: "manual_test" }>) {
    launches.push(input);
    if (launchFailure) throw new Error(launchFailure);
    const [session] = await setup.setup.database.insert(taskTerminalSessions).values(sessionValues(setup.setup, setup.decisionId, { purpose: input.purpose, agent: input.choice.agent, model: input.choice.model, effort: input.choice.effort })).returning();
    runtime.start({ sessionId: session!.id, cwd: "/work/issue-41", contextDir: "/tmp/session-context", prompt: input.prompt, purpose: input.purpose, model: input.choice.model, effort: input.choice.effort, permissionMode: "bypass", handlers: { onAssistantText: () => undefined, onHook: () => undefined, onPermission: async () => ({ behavior: "allow" }), onExit: () => undefined } });
    return { session, created: true };
  } };
  const service = new ManualTestGuideService({ guides, launcher: launcher as never, log: new ManualTestLog(logger), now: () => new Date("2026-12-09T12:00:00.000Z"), origins: { findSession: async (sessionId) => sessionId === source[0]!.id ? { actorId: setup.setup.ownerId, agent: "claude", model: "opus", effort: "high" } : null }, context: { load: async () => ({ issue: { number: 41, title: "Adicionar filtro", body: "Filtrar pelo estado." }, folder: "/work/issue-41", route: "PRD", baseBranch: "main", specPath: "docs/specs/filtro/spec.md", tasksFolder: "docs/specs/filtro" }) } });
  return { setup: setup.setup, decisionId: setup.decisionId, source: source[0]!, guides, runtime, launches, events, service };
}
