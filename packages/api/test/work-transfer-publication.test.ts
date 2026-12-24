import { afterEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { WorkMachineClaims } from "../src/application/services/machines/workMachineClaims";
import { PublicationService } from "../src/application/services/publication/publicationService";
import { DrizzleWorkMachineDao } from "../src/infra/database/dao/machines/drizzleWorkMachineDao";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { createPublicationStageLoader } from "../src/infra/publicationStageComposition";
import { createTerminalLauncher } from "../src/infra/terminalComposition";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { GitBranchOrigin } from "../src/infra/worktrees/gitBranchOrigin";
import { GitCheckoutBranchPreparer } from "../src/infra/worktrees/gitCheckoutBranchPreparer";
import { taskMachines, taskPublications, taskReviewCycles } from "../src/infra/database/schema";
import { publicationStepWorld } from "./publication-step-support";
import { realPublicationFixture } from "./publication-support";
import { closeTaskFixture } from "./task-api-support";
import { HARNESS_NOW } from "./terminal-harness";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { bringToNotebook, endAllSessions } from "./work-transfer-continuation-support";
import { cloneOfGithub, commitFile } from "./work-transfer-machines-support";
import { ISSUE_BRANCH, git, githubOf } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

type CasaWork = Awaited<ReturnType<typeof realPublicationFixture>>["work"];

async function moveFromCasa(work: CasaWork) {
  const bare = githubOf(work.clone);
  git(work.clone, ["push", "-q", bare, "HEAD:refs/heads/main", `${ISSUE_BRANCH}:${ISSUE_BRANCH}`]);
  return bringToNotebook(work, { clone: await cloneOfGithub(bare) });
}

function notebookPublication({ work, harness }: Pick<Awaited<ReturnType<typeof realPublicationFixture>>, "work" | "harness">) {
  const { database } = work.setup;
  const launcher = createTerminalLauncher(database, { env: harness.env, context: harness.context, hostId: NOTEBOOK, now: () => HARNESS_NOW, tools: { has: async () => true } });
  return new PublicationService({ stageLoader: createPublicationStageLoader(database, NOTEBOOK), publications: new DrizzlePublicationDao(database), origins: new GitBranchOrigin(), branches: new GitCheckoutBranchPreparer(), launcher, hasActiveSessionAtPath: async () => false, logStarted: () => undefined, logFinished: () => undefined, hostId: NOTEBOOK, machineClaims: new WorkMachineClaims(new DrizzleWorkMachineDao(database)), now: () => HARNESS_NOW });
}

describe("publishing after the work was brought to another machine", () => {
  it("V-06c publishes again here a publication that was blocked on the previous owner", async () => {
    const world = await publicationStepWorld();
    await world.completeTurn();
    await world.step.run();
    await endAllSessions(world.work);
    await moveFromCasa(world.work);
    const view = await notebookPublication(world).start({ ...world.input, requestKey: crypto.randomUUID() });
    expect(view).toMatchObject({ state: "publishing", sessionId: expect.any(String) });
    const stored = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, view.id));
    expect(stored[0]).toMatchObject({ hostId: NOTEBOOK });
  });

  it("V-06i shows that the code changed when the approved Regression had code that was not pushed", async () => {
    const { work } = await realPublicationFixture();
    const { database, taskId, ownerId } = work.setup;
    const scope = { taskId, projectId: work.setup.project.id };
    await database.insert(taskMachines).values({ taskId, hostId: machineIdentity(), assignedBy: ownerId });
    git(work.clone, ["push", "-q", githubOf(work.clone), `${ISSUE_BRANCH}:${ISSUE_BRANCH}`]);
    await commitFile(work.worktree, "only-in-casa.ts");
    const codeTree = await createWorkCodeService(database).current(scope);
    await database.update(taskReviewCycles).set({ codeTree }).where(and(eq(taskReviewCycles.taskId, taskId), eq(taskReviewCycles.kind, "regression")));
    expect(await createPublicationStageLoader(database).load(scope)).toMatchObject({ blockReason: null });
    git(work.clone, ["push", "-q", githubOf(work.clone), "HEAD:refs/heads/main"]);
    await bringToNotebook(work, { clone: await cloneOfGithub(githubOf(work.clone)) });
    expect(await createPublicationStageLoader(database, NOTEBOOK).load(scope)).toMatchObject({ blockReason: "regression_stale" });
  });
});
