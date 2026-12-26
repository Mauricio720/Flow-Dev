import { access } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskPublications } from "../src/infra/database/schema";
import { automationRequestKey } from "../src/application/services/automation/automationRequestKeys";
import { createPublicationWorktreeCleanup } from "../src/infra/worktreeComposition";
import { seedAutomation } from "./automation-support";
import { closeTaskFixture } from "./task-api-support";
import { HARNESS_NOW } from "./terminal-harness";
import { cleanupTerminalFolders } from "./terminal-support";
import { ISSUE_BRANCH } from "./worktree-support";
import { choiceRow, localBranch, publishedWorld } from "./worktree-remove-support";
import { PublicationFinisher } from "../src/application/services/publication/publicationFinisher";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { DrizzleSessionControlDao } from "../src/infra/database/dao/terminal/drizzleSessionControlDao";
import { publishingAutomationWorld } from "./automation-publication-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation publication worktree retention", () => {
  it("keeps the worktree after an automation publication opens", async () => {
    const world = await publishedWorld("publishing");
    const publication = await new DrizzlePublicationDao(world.setup.database).latestForTask(world.setup.taskId);
    await seedAutomation(world.setup, { publicationId: publication!.id });
    await finish(world, publication!);
    await access(world.worktree);
    expect(localBranch(world)).toContain(ISSUE_BRANCH);
    expect((await choiceRow(world)).removedAt).toBeNull();
  });
  it("recognizes an automation publication by its key before publication_id is stored", async () => {
    const world = await publishedWorld("publishing");
    const automation = await seedAutomation(world.setup, { sequence: 3, publicationId: null });
    const requestKey = automationRequestKey({ automationId: automation.id, sequence: 3 });
    await world.setup.database.update(taskPublications).set({ requestKey }).where(eq(taskPublications.taskId, world.setup.taskId));
    const publication = await new DrizzlePublicationDao(world.setup.database).latestForTask(world.setup.taskId);
    await finish(world, publication!);
    await access(world.worktree);
    expect((await choiceRow(world)).removedAt).toBeNull();
  });
  it("keeps the worktree for a manual publication after the automation opened a PR", async () => {
    const world = await publishedWorld("publishing");
    const publication = await new DrizzlePublicationDao(world.setup.database).latestForTask(world.setup.taskId);
    await seedAutomation(world.setup, { publicationId: publication!.id });
    const cleanup = createPublicationWorktreeCleanup(world.setup.database, { now: () => HARNESS_NOW });
    await cleanup.afterOpened({ ...publication!, id: crypto.randomUUID(), requestKey: crypto.randomUUID() });
    await access(world.worktree);
    expect((await choiceRow(world)).removedAt).toBeNull();
  });
  it("stores the id of the publication the step started and keeps the worktree when published again", async () => {
    const world = await publishingAutomationWorld();
    await world.step.run();
    const first = await world.latest();
    expect((await world.automation()).publicationId).toBe(first.id);
    await finish(world, first);
    await world.endSessions();
    await world.step.run();
    expect(await world.automation()).toMatchObject({ state: "completed", publicationId: first.id });
    await createPublicationWorktreeCleanup(world.setup.database, { now: () => HARNESS_NOW }).afterOpened({ ...first, id: crypto.randomUUID(), requestKey: crypto.randomUUID() });
    await access(world.worktree);
    expect((await choiceRow(world as never)).removedAt).toBeNull();
  });
  it("recovers the publication id from its key when the service stopped before storing it", async () => {
    const world = await publishingAutomationWorld();
    await world.step.run();
    const first = await world.latest();
    await world.forgetPublicationId();
    await finish(world, first);
    await world.endSessions();
    await world.step.run();
    expect(await world.automation()).toMatchObject({ state: "completed", publicationId: first.id });
  });
  it("removes the worktree when no automation publication opened", async () => {
    const world = await publishedWorld("publishing");
    const publication = await new DrizzlePublicationDao(world.setup.database).latestForTask(world.setup.taskId);
    await seedAutomation(world.setup, { state: "cancelled", endedAt: HARNESS_NOW, publicationId: null });
    await finish(world, publication!);
    await expect(access(world.worktree)).rejects.toThrow();
  });
});

async function finish(world: { setup: Awaited<ReturnType<typeof publishedWorld>>["setup"]; worktree: string }, publication: NonNullable<Awaited<ReturnType<DrizzlePublicationDao["latestForTask"]>>>) {
  const cleanup = createPublicationWorktreeCleanup(world.setup.database, { now: () => HARNESS_NOW });
  const finisher = new PublicationFinisher({ publications: new DrizzlePublicationDao(world.setup.database), controls: new DrizzleSessionControlDao(world.setup.database), files: { read: async () => null, remove: async () => {} }, log: { finished: () => {} }, worktreeCleanup: cleanup });
  await finisher.finish(publication, world.worktree, { category: "opened", state: "opened", prUrl: "https://github.com/acme/shop/pull/57", reason: null, commits: [], leftOut: [], report: null }, HARNESS_NOW);
}
