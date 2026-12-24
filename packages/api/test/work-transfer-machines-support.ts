import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createMachineBoundAuthorization } from "../src/infra/machineComposition";
import { createWorkMachineController, type WorkTransferOverrides } from "../src/infra/workTransferComposition";
import { TasksController } from "../src/controllers/tasksController";
import { createTasksRouter } from "../src/routers/tasks";
import { workAuthorizationFor } from "./terminal-harness";
import { PROJECT_REMOTE, temporaryFolder } from "./terminal-support";
import { CASA, NOTEBOOK, checkoutsForMachines } from "./two-machines-support";
import { transferWorld } from "./work-transfer-support";
import { ISSUE_BRANCH, committedClone, git, githubOf } from "./worktree-support";

export const UNREACHABLE_REMOTE = "http://127.0.0.1:1/";

export async function commitFile(clone: string, name: string) {
  await writeFile(join(clone, name), `${name}\n`);
  git(clone, ["add", name]);
  git(clone, ["commit", "-q", "-m", name]);
  return git(clone, ["rev-parse", "HEAD"]);
}

export async function cloneOfGithub(bare: string) {
  const root = join(await temporaryFolder("notebook-"), "shop");
  git(dirname(bare), ["clone", "-q", "-b", "main", bare, root]);
  git(root, ["remote", "set-url", "origin", PROJECT_REMOTE]);
  git(root, ["config", `url.${bare}.insteadOf`, PROJECT_REMOTE]);
  git(root, ["config", "user.email", "flow@test.local"]);
  git(root, ["config", "user.name", "Flow Test"]);
  return root;
}

export async function twoMachines() {
  const world = await transferWorld();
  const casa = await committedClone();
  const bare = githubOf(casa);
  git(casa, ["push", "-q", bare, "HEAD:refs/heads/main"]);
  const notebook = await cloneOfGithub(bare);
  return { ...world, casa, notebook, bare, worktree: join(dirname(notebook), "shop-worktrees", "issue-41") };
}

export type TwoMachines = Awaited<ReturnType<typeof twoMachines>>;

export async function configureNotebook(world: TwoMachines, path = world.notebook) {
  const { notebook } = checkoutsForMachines(world.setup.database);
  await notebook.save({ userId: world.setup.ownerId, projectId: world.setup.project.id, path, verifiedAt: new Date() });
}

export async function pushIssueCommits(world: TwoMachines, names: string[]) {
  git(world.casa, ["switch", "-q", "-c", "casa-work"]);
  const shas: string[] = [];
  for (const name of names) shas.push(await commitFile(world.casa, name));
  git(world.casa, ["push", "-q", world.bare, `casa-work:${ISSUE_BRANCH}`]);
  git(world.casa, ["switch", "-q", "-"]);
  return shas;
}

export function machineApi(world: TwoMachines, overrides: WorkTransferOverrides = {}) {
  const { workAuthorization } = workAuthorizationFor(world.setup);
  const machine = createWorkMachineController(world.setup.database, { hostId: NOTEBOOK, workAuthorization, ...overrides });
  const router = createTasksRouter(new TasksController(world.setup.taskDao, world.setup.repositoryAccess), undefined, { machine });
  const callerFor = (userId: string) => router.createCaller({ principal: { userId, sessionId: world.setup.sessionId }, requestId: "transfer-test" });
  const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId };
  const transfer = (input: Partial<{ version: number; force: boolean; withoutRemote: boolean }> = {}, userId = world.setup.ownerId) => callerFor(userId).machine.transfer({ ...scope, version: 1, force: false, withoutRemote: false, ...input });
  const preview = () => callerFor(world.setup.ownerId).machine.preview(scope);
  const operateInCasa = () => createMachineBoundAuthorization(world.setup.database, { hostId: CASA, authorization: workAuthorization }).requireOperate({ ...scope, actorId: world.setup.ownerId });
  return { transfer, preview, operateInCasa };
}
