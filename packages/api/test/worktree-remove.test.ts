import { afterEach, describe, expect, it, vi } from "vitest";
import { access, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createWorktreeRemovalService } from "../src/infra/publicationStageComposition";
import { closeTaskFixture } from "./task-api-support";
import { HARNESS_NOW } from "./terminal-harness";
import { cleanupTerminalFolders } from "./terminal-support";
import { ISSUE_BRANCH, refusalOf, setChoice } from "./worktree-support";
import { attachPublicationSession, choiceRow, localBranch, lockBranchRef, ownerName, publishedWorld, removeInput, seedReviewingCycle, seedSession } from "./worktree-remove-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

type World = Awaited<ReturnType<typeof publishedWorld>>;

async function expectRefused(world: World, message: string) {
  const error = await refusalOf(world.harness.caller.worktree.remove(removeInput(world)));
  expect(error).toMatchObject({ code: "PRECONDITION_FAILED", message });
  await access(world.worktree);
  expect(localBranch(world)).toContain(ISSUE_BRANCH);
  expect((await choiceRow(world)).removedAt).toBeNull();
}

describe("tasks.worktree.remove", () => {
  it("V-07f refuses while the work is not removable and keeps the folder and the branch", async () => {
    await expectRefused(await publishedWorld("blocked"), "Remova o worktree depois de uma publicação aberta");
    await expectRefused(await publishedWorld("publishing"), "Há uma publicação em andamento");
    const reviewing = await publishedWorld();
    await seedReviewingCycle(reviewing);
    await expectRefused(reviewing, "Há uma revisão em andamento neste trabalho");
    const waiting = await publishedWorld();
    await seedSession(waiting, "waiting");
    await expectRefused(waiting, "Há uma sessão aberta neste trabalho; encerre-a antes de remover o worktree");
    const checkout = await publishedWorld();
    await setChoice(checkout.setup, "checkout");
    await expectRefused(checkout, "Este trabalho não usa worktree");
  });

  it("V-07f explains a dirty worktree as the reason it cannot be removed", async () => {
    const world = await publishedWorld();
    await writeFile(join(world.worktree, "README.md"), "# Mudança\n");
    const removal = createWorktreeRemovalService(world.setup.database);
    expect(await removal.blockReason({ taskId: world.setup.taskId, issueNumber: 41, checkoutRoot: world.clone })).toBe("Há mudanças não commitadas no worktree");
    await expectRefused(world, "Há mudanças não commitadas no worktree");
  });

  it("V-07g removes a published, clean and pushed worktree with its branch and records who and when", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await publishedWorld();
    await seedSession(world, "ended");
    const stage = await world.harness.caller.worktree.remove(removeInput(world));
    expect(stage).toMatchObject({ branchWarning: null, lastOpenedUrl: "https://github.com/acme/shop/pull/57", worktree: { removable: false, removeBlockReason: null, removedAt: HARNESS_NOW.toISOString(), removedBy: await ownerName(world) } });
    await expect(access(world.worktree)).rejects.toThrow();
    expect(localBranch(world)).toBe("");
    expect(await choiceRow(world)).toMatchObject({ removedAt: HARNESS_NOW, removedBy: world.setup.ownerId });
    expect(info).toHaveBeenCalledWith("[worktree_removed]", JSON.stringify({ taskId: world.setup.taskId, branchDeleted: true }));
  });

  it("V-07g does not wait for the session of the opened publication that Flow Dev is already ending", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await publishedWorld();
    await attachPublicationSession(world, await seedSession(world, "waiting"));
    const removal = createWorktreeRemovalService(world.setup.database);
    expect(await removal.blockReason({ taskId: world.setup.taskId, issueNumber: 41, checkoutRoot: world.clone })).toBeNull();
    await seedSession(world, "running");
    expect(await removal.blockReason({ taskId: world.setup.taskId, issueNumber: 41, checkoutRoot: world.clone })).toBe("Há uma sessão aberta neste trabalho; encerre-a antes de remover o worktree");
  });

  it("V-07g records the removal and warns when git refuses to delete the branch", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await publishedWorld();
    await lockBranchRef(world);
    const stage = await world.harness.caller.worktree.remove(removeInput(world));
    expect(stage.branchWarning).toMatch(new RegExp(`^Worktree removido; a branch ${ISSUE_BRANCH} não pôde ser apagada: .*lock`));
    expect(stage.worktree).toMatchObject({ removedAt: HARNESS_NOW.toISOString() });
    await expect(access(world.worktree)).rejects.toThrow();
    expect(localBranch(world)).toContain(ISSUE_BRANCH);
    expect((await choiceRow(world)).removedAt).toEqual(HARNESS_NOW);
  });

  it("V-07h refuses a member with read access and leaves the folder, the branch and removed_at intact", async () => {
    const world = await publishedWorld();
    await world.setup.authorize(world.setup.readerId);
    const error = await refusalOf(world.harness.callerFor(world.setup.readerId).worktree.remove(removeInput(world)));
    expect(error.code).toBe("FORBIDDEN");
    await access(world.worktree);
    expect(localBranch(world)).toContain(ISSUE_BRANCH);
    expect((await choiceRow(world)).removedAt).toBeNull();
  });
});
