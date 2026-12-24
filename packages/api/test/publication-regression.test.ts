import { afterEach, describe, expect, it } from "vitest";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { and, eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { seedExecutionReview } from "./execution-review-flow-support";
import { publicationRegressionWorld } from "./publication-regression-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const RELEASED = { available: true, blockReason: null };
const STALE = { available: false, blockReason: "regression_stale" };

describe("publication gated by the Regression", () => {
  it("V-09d releases the approved code and blocks once a code file changes", async () => {
    const world = await publicationRegressionWorld();
    expect(await world.stage()).toMatchObject(RELEASED);
    await world.write("apps/web/page.ts", "export const changed = true;\n");
    expect(await world.stage()).toMatchObject(STALE);
  });

  it("V-09e stays released after a Markdown change and after committing the same code", async () => {
    const world = await publicationRegressionWorld();
    await world.write("apps/web/new.ts", "export const added = true;\n");
    await world.setRegression({ codeTree: await world.currentTree() });
    await world.write("README.md", "# Report\n");
    expect(await world.stage()).toMatchObject(RELEASED);
    git(world.work.worktree, ["add", "-A"]);
    git(world.work.worktree, ["commit", "-q", "-m", "feature"]);
    expect(await world.stage()).toMatchObject(RELEASED);
  });

  it("V-09f releases changes accepted for the current code and blocks the next change", async () => {
    const world = await publicationRegressionWorld();
    await world.write("apps/web/page.ts", "export const first = true;\n");
    expect(await world.stage()).toMatchObject(STALE);
    await world.setRegression({ state: "accepted", codeTree: await world.currentTree() });
    expect(await world.stage()).toMatchObject(RELEASED);
    await world.write("apps/web/page.ts", "export const second = true;\n");
    expect(await world.stage()).toMatchObject(STALE);
  });

  it("V-09g also requires the Regression on the direct route with an approved execution review", async () => {
    const world = await publicationRegressionWorld();
    const { setup } = world.work;
    await seedExecutionReview({ setup, state: "approved" });
    await setup.database.delete(taskReviewCycles).where(and(eq(taskReviewCycles.taskId, setup.taskId), eq(taskReviewCycles.kind, "review")));
    expect(await world.stage()).toMatchObject(RELEASED);
    await world.removeRegression();
    expect(await world.stage()).toMatchObject({ available: false, blockReason: "regression_pending" });
  });

  it("V-09g reports unknown without a recorded tree or without git", async () => {
    const world = await publicationRegressionWorld();
    const unknown = { available: false, blockReason: "regression_unknown" };
    await world.setRegression({ codeTree: null });
    expect(await world.stage()).toMatchObject(unknown);
    await world.setRegression({ codeTree: await world.currentTree() });
    expect(await world.stage()).toMatchObject(RELEASED);
    await rm(join(world.work.worktree, ".git"), { force: true });
    expect(await world.stage()).toMatchObject(unknown);
  });
});
