import { afterEach, describe, expect, it } from "vitest";
import { taskPlanningDecisions } from "../src/infra/database/schema";
import { T10 } from "./plan-support";
import { seedVersions } from "./task-set-support";
import { closeTaskFixture } from "./task-api-support";
import { seedSession } from "./terminal-execution-support";
import { readySetup } from "./terminal-open-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

type World = Awaited<ReturnType<typeof readySetup>>;
type PastSession = { purpose: string; model: string; effort: string; minutesAgo: number };

const MINUTE_MS = 60_000;
const OPUS_HIGH = { agent: "claude", model: "opus", effort: "high" } as const;
const OPUS_MEDIUM = { agent: "claude", model: "opus", effort: "medium" } as const;
const SONNET_XHIGH = { agent: "claude", model: "sonnet", effort: "xhigh" } as const;
const scopeOf = (world: World) => ({ projectId: world.setup.project.id, taskId: world.setup.taskId });

async function seedPastSession(world: World, session: PastSession) {
  const [decision] = await world.setup.database.select().from(taskPlanningDecisions);
  const openedAt = new Date(Date.now() - session.minutesAgo * MINUTE_MS);
  await seedSession({ setup: world.setup, decisionId: decision!.id }, { purpose: session.purpose, agent: "claude", model: session.model, effort: session.effort, status: "ended", openedAt });
}

async function generationPreflight(world: World) {
  await seedVersions(world.setup, { path: "docs/specs/a/spec.md", versions: [{ skill: "spec-writer", content: "a", at: T10 }] });
  return world.harness.caller.terminal.preflight({ ...scopeOf(world), purpose: { kind: "generate_tasks" } });
}

describe("tasks.terminal.preflight remembers the choice of the step", () => {
  it("opens task generation with the latest choice used for that step", async () => {
    const world = await readySetup();
    await seedPastSession(world, { purpose: "generate_tasks", ...OPUS_HIGH, minutesAgo: 30 });
    await seedPastSession(world, { purpose: "generate_tasks", ...OPUS_MEDIUM, minutesAgo: 20 });
    await seedPastSession(world, { purpose: "route", ...SONNET_XHIGH, minutesAgo: 10 });
    expect((await generationPreflight(world)).choice).toEqual(OPUS_MEDIUM);
  });

  it("opens the route session with the latest route choice, and an explicit choice still wins", async () => {
    const world = await readySetup();
    await seedPastSession(world, { purpose: "route", ...SONNET_XHIGH, minutesAgo: 10 });
    await seedPastSession(world, { purpose: "generate_tasks", ...OPUS_MEDIUM, minutesAgo: 5 });
    expect((await world.harness.caller.terminal.preflight(scopeOf(world))).choice).toEqual(SONNET_XHIGH);
    const explicit = await world.harness.caller.terminal.preflight({ ...scopeOf(world), purpose: { kind: "route", choice: OPUS_HIGH } });
    expect(explicit.choice).toEqual(OPUS_HIGH);
  });

  it("falls back to the default when the remembered choice is no longer offered", async () => {
    const world = await readySetup();
    await seedPastSession(world, { purpose: "generate_tasks", model: "opus-legacy", effort: "low", minutesAgo: 5 });
    expect((await generationPreflight(world)).choice).toEqual(OPUS_MEDIUM);
  });
});
