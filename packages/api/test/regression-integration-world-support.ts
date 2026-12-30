import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { eq } from "drizzle-orm";
import { createSessionWorker, type WorkerOverrides } from "../src/infra/sessionWorkerComposition";
import { createRegressionService } from "../src/infra/regressionComposition";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { taskReviewCycles } from "../src/infra/database/schema";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { ScriptedSessionRuntime } from "../src/infra/terminal/scriptedSessionRuntime";
import { GitWorktreeManager } from "../src/infra/worktrees/gitWorktreeManager";
import { worktreeTargetOf } from "../src/application/services/worktrees/worktreeRules";
import { FOLDER, agentScript, type AgentScripts } from "./regression-integration-agent-support";
import { BASE_CONTENT, WORK_CONTENT, advanceBaseWith, publishBase } from "./regression-integration-support";
import { seedTaskSet } from "./plan-support";
import { RecordingLog } from "./session-worker-support";
import { regressionReads } from "./regression-integration-reads-support";
import { worktreeWorld } from "./worktree-support";

const ISSUE_NUMBER = 41;
const MAX_TICKS = 40;

export type IntegrationWorldOptions = AgentScripts & { conflicts?: string[]; pending?: Record<string, string> };

async function preparedFolder(options: IntegrationWorldOptions) {
  const world = await worktreeWorld();
  await seedTaskSet(world as never, { ids: ["task_01"] });
  const ensured = await new GitWorktreeManager(new ExecGitCheckoutInspector()).ensure(worktreeTargetOf(world.clone, ISSUE_NUMBER));
  if (ensured.kind !== "ready") throw new Error("A worktree do teste não foi criada.");
  const conflicts = options.conflicts ?? ["src/a.ts"];
  const put = async (path: string, content: string) => {
    await mkdir(dirname(join(world.worktree, path)), { recursive: true });
    await writeFile(join(world.worktree, path), content);
  };
  for (const [path, content] of Object.entries(options.pending ?? {})) await put(path, content);
  for (const path of conflicts) await put(path, WORK_CONTENT);
  publishBase(world);
  let baseSha = "";
  for (const path of conflicts) baseSha = await advanceBaseWith(world, path, BASE_CONTENT);
  return { ...world, put, remove: (path: string) => rm(join(world.worktree, path)), baseSha };
}

export async function integrationWorld(options: IntegrationWorldOptions = {}) {
  const folder = await preparedFolder(options);
  const { database, taskId, ownerId, project } = folder.setup;
  const clock = { now: () => new Date() };
  const log = new RecordingLog();
  const runtime = new ScriptedSessionRuntime({ script: agentScript(options) });
  const build = (extra: Partial<WorkerOverrides> = {}) => createSessionWorker(database, { runtimes: { claude: runtime }, env: folder.harness.env, now: clock.now, hostId: machineIdentity(), workerId: "worker-1", log, tools: { has: async () => true }, ...extra });
  const created = await new DrizzleReviewCycleDao(database).create({ taskId, projectId: project.id, hostId: machineIdentity(), startedBy: ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: FOLDER, partial: false, basis: "tasks", criteriaId: null, kind: "regression", stepRole: "regression" });
  const current = async () => (await database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, created.id)))[0]!;
  const world = { ...folder, clock, log, runtime, build, worker: build(), cycleId: created.id, current };
  const settle = () => Promise.all([...world.runtime.runners.values()].map((runner) => runner.settled()));
  const tick = async (times = 1) => {
    for (let step = 0; step < times; step += 1) {
      await world.worker.supervisor.tick();
      await settle();
      await world.worker.idle();
    }
  };
  const until = async (reached: () => Promise<boolean> | boolean) => {
    for (let step = 0; step < MAX_TICKS; step += 1) {
      if (await reached()) return;
      await tick();
    }
    throw new Error(`O ciclo parou em ${JSON.stringify(await current())}`);
  };
  const stateIs = (state: string, stepRole?: string) => until(async () => (await current()).state === state && (!stepRole || (await current()).stepRole === stepRole));
  const service = createRegressionService(database, { env: folder.harness.env, now: clock.now });
  return Object.assign(world, { tick, until, stateIs }, regressionReads({ ...world, service, settle }));
}

export type IntegrationWorld = Awaited<ReturnType<typeof integrationWorld>>;
