import { afterEach, describe, expect, it } from "vitest";
import { taskPublications, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { publicationRegressionWorld } from "./publication-regression-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const PR_URL = "https://github.com/acme/app/pull/57";

async function recordsOf(world: Awaited<ReturnType<typeof publicationRegressionWorld>>) {
  const database = world.work.setup.database;
  return { publications: await database.select().from(taskPublications), sessions: await database.select().from(taskTerminalSessions) };
}

async function seedOpenedPullRequest(world: Awaited<ReturnType<typeof publicationRegressionWorld>>) {
  const dao = new DrizzlePublicationDao(world.work.setup.database);
  const input = world.startInput();
  const record = await dao.insertPublishing({ taskId: input.taskId, projectId: input.projectId, hostId: world.hostId, startedBy: input.actorId, requestKey: input.requestKey, agent: "claude", model: "opus", effort: "max", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes" });
  if (record === "conflict") throw new Error("seed conflict");
  await dao.finish({ id: record.id, revision: record.revision, state: "opened", prUrl: PR_URL, reason: null, report: null, at: new Date("2026-12-01T10:00:00Z") });
}

describe("publication start with the Regression", () => {
  it("V-09h refuses on click when the code changed after the screen showed it released", async () => {
    const world = await publicationRegressionWorld();
    expect(await world.stage()).toMatchObject({ available: true, blockReason: null });
    await world.write("apps/web/page.ts", "export const late = true;\n");
    await expect(world.service.start(world.startInput())).rejects.toMatchObject({ reason: "publication_unavailable", fieldErrors: { blockReason: "regression_stale" } });
    expect(await recordsOf(world)).toEqual({ publications: [], sessions: [] });
  });

  it("V-09i keeps the open pull request visible and refuses to publish again without a Regression", async () => {
    const world = await publicationRegressionWorld();
    await seedOpenedPullRequest(world);
    await world.removeRegression();
    const before = await recordsOf(world);
    expect(await world.stage()).toMatchObject({ blockReason: "regression_pending", latest: { state: "opened", prUrl: PR_URL }, lastOpenedUrl: PR_URL });
    await expect(world.service.start(world.startInput())).rejects.toMatchObject({ reason: "publication_unavailable", fieldErrors: { blockReason: "regression_pending" } });
    expect(await recordsOf(world)).toEqual(before);
    expect(before.publications).toHaveLength(1);
  });
});
