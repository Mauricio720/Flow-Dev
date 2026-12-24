import { afterEach, describe, expect, it } from "vitest";
import { rm, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { taskReviewCycles, users } from "../src/infra/database/schema";
import { FIXER, RUNNER, regressionApiWorld, type RegressionApiWorld } from "./regression-api-support";
import { seedCycle } from "./qa-cycle-start-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { setChoice } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const DEFAULT_CHOICE = { agent: "claude", model: "opus", effort: "medium" };
const ENDED_AT = new Date("2026-12-02T10:00:00Z");

const scopeOf = (world: RegressionApiWorld) => ({ taskId: world.setup.taskId, projectId: world.setup.project.id });

async function decidedRegression(world: RegressionApiWorld, state: "approved" | "accepted") {
  await setChoice(world.setup, "checkout");
  await seedCycle({ world });
  const started = await world.regression.start(world.regressionInput());
  const codeTree = await world.regressionDeps.code.current(scopeOf(world));
  await world.setup.database.update(taskReviewCycles).set({ state, codeTree, endedAt: ENDED_AT, endedBy: world.setup.ownerId }).where(eq(taskReviewCycles.id, started.cycleId));
  return started.cycleId;
}

async function editCode(world: RegressionApiWorld, path: string, content: string) {
  await mkdir(join(world.clone, path, ".."), { recursive: true });
  await writeFile(join(world.clone, path), content);
}

describe("regression cycle read", () => {
  it("V-05f opens the gate with default choices before any Regression", async () => {
    const world = await regressionApiWorld();
    await seedCycle({ world });
    expect(await world.regression.get(scopeOf(world))).toEqual({ gate: { open: true, reason: null }, defaults: { runner: DEFAULT_CHOICE, executor: DEFAULT_CHOICE }, cycle: null });
  });

  it("V-05f closes the gate while the review is not finished", async () => {
    const world = await regressionApiWorld();
    expect((await world.regression.get(scopeOf(world))).gate).toEqual({ open: false, reason: "review_not_approved" });
  });

  it.each([["review", "review_active"], ["qa", "qa_active"], ["regression", "regression_active"]] as const)("V-05f names the open %s cycle", async (kind, reason) => {
    const world = await regressionApiWorld();
    await seedCycle({ world });
    await seedCycle({ world, kind, state: "reviewing", startedAt: new Date("2026-11-02T00:00:00Z") });
    expect((await world.regression.get(scopeOf(world))).gate).toEqual({ open: false, reason });
  });

  it("V-05f keeps the last Regression choices and shows who accepted and when", async () => {
    const world = await regressionApiWorld();
    const cycleId = await decidedRegression(world, "accepted");
    const [owner] = await world.setup.database.select().from(users).where(eq(users.id, world.setup.ownerId));
    const state = await world.regression.get(scopeOf(world));
    expect(state.defaults).toEqual({ runner: RUNNER, executor: FIXER });
    expect(state.cycle).toMatchObject({ id: cycleId, state: "accepted", endedBy: owner!.displayName ?? owner!.name, endedAt: ENDED_AT, sessions: { regression: null, execute: null }, rounds: [], pending: false, needsAnswer: false, code: "current" });
    expect(owner!.displayName ?? owner!.name).not.toBeNull();
  });

  it("V-07h reports current for the approved code and for a new QA that changes no code", async () => {
    const world = await regressionApiWorld();
    await decidedRegression(world, "approved");
    expect((await world.regression.get(scopeOf(world))).cycle?.code).toBe("current");
    await seedCycle({ world, kind: "qa", state: "approved", startedAt: new Date("2026-12-03T00:00:00Z") });
    await editCode(world, "docs/qa/reports/rodada.md", "# QA\n");
    await editCode(world, ".flow-spec/qa.txt", "ok\n");
    expect((await world.regression.get(scopeOf(world))).cycle?.code).toBe("current");
  });

  it("V-07h reports changed once a code file changes after the approval", async () => {
    const world = await regressionApiWorld();
    await decidedRegression(world, "approved");
    await editCode(world, "src/changed.ts", "export const changed = true;\n");
    expect((await world.regression.get(scopeOf(world))).cycle?.code).toBe("changed");
  });

  it("V-07h reports unknown without git or without a recorded tree", async () => {
    const world = await regressionApiWorld();
    const cycleId = await decidedRegression(world, "approved");
    await rm(join(world.clone, ".git"), { recursive: true, force: true });
    expect((await world.regression.get(scopeOf(world))).cycle?.code).toBe("unknown");
    await world.setup.database.update(taskReviewCycles).set({ codeTree: null }).where(eq(taskReviewCycles.id, cycleId));
    expect((await world.regression.get(scopeOf(world))).cycle?.code).toBe("unknown");
  });

});
