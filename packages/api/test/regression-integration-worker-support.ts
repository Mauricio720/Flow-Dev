import { and, eq } from "drizzle-orm";
import { createSessionWorker } from "../src/infra/sessionWorkerComposition";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { taskReviewCycles, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { ScriptedSessionRuntime } from "../src/infra/terminal/scriptedSessionRuntime";
import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { seedTaskSet } from "./plan-support";
import { BASE_CONTENT, CONFLICT_PATH, WORK_CONTENT, advanceBaseWith } from "./regression-integration-support";
import { ControlledClock, RecordingLog, RecordingPermissions } from "./session-worker-support";
import { worktreeWorld } from "./worktree-support";

const FOLDER = "docs/specs/login";
const REPORT = `${FOLDER}/regressao/2026-12-29-rodada-1.md`;
const stage = (content: string): ScriptStep => ({ kind: "write_file", path: `${FOLDER}/regressao/etapa.md`, content });
const rest: ScriptStep[] = [{ kind: "end_turn" }, { kind: "wait_message" }, { kind: "wait_message" }];

function script({ purpose }: ScriptContext): ScriptStep[] {
  if (purpose === "regression_execute") return [{ kind: "write_file", path: CONFLICT_PATH, content: WORK_CONTENT }, stage("etapa: regressao\n"), ...rest];
  const failures = "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|\n| F-01 | login | feature | falha |\n## Correções sugeridas\n### F-01\nAjustar o login.";
  return [{ kind: "write_file", path: REPORT, content: failures }, stage(`etapa: quebras\nrelatorio: ${REPORT}\n`), ...rest];
}

export async function correctionBeforeConflict() {
  const world = await worktreeWorld();
  const { database, taskId, ownerId, project } = world.setup;
  await seedTaskSet(world as never, { ids: ["task_01"] });
  const clock = new ControlledClock();
  const runtime = new ScriptedSessionRuntime({ script });
  const worker = createSessionWorker(database, { runtimes: { claude: runtime }, env: world.harness.env, now: clock.now, hostId: machineIdentity(), workerId: "worker-1", log: new RecordingLog(), permissions: new RecordingPermissions(), tools: { has: async () => true } });
  const created = await new DrizzleReviewCycleDao(database).create({ taskId, projectId: project.id, hostId: machineIdentity(), startedBy: ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: FOLDER, partial: false, basis: "tasks", criteriaId: null, kind: "regression", stepRole: "regression" });
  const current = async () => (await database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, created.id)))[0]!;
  const tick = async () => {
    clock.advance(1_000);
    await worker.supervisor.tick();
    await Promise.all([...runtime.runners.values()].map((runner) => runner.settled()));
    await worker.idle();
  };
  const until = async (reached: () => Promise<boolean>) => {
    for (let round = 0; round < 10; round += 1) {
      if (await reached()) return;
      await tick();
    }
    throw new Error(`O ciclo parou em ${JSON.stringify(await current())}`);
  };
  await until(async () => (await current()).state === "caveats");
  await database.update(taskReviewCycles).set({ state: "executing", stepRole: "execute", stepStartedAt: clock.now() }).where(eq(taskReviewCycles.id, created.id));
  await until(async () => Boolean((await current()).executeSessionId));
  const sessions = () => database.select().from(taskTerminalSessions).where(and(eq(taskTerminalSessions.reviewCycleId, created.id), eq(taskTerminalSessions.purpose, "regression_execute")));
  const messagesTo = (sessionId: string) => database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, sessionId));
  const advanceBase = () => advanceBaseWith(world, CONFLICT_PATH, BASE_CONTENT);
  const retry = () => database.update(taskReviewCycles).set({ pendingAction: "retry", pendingBy: ownerId, pendingAt: clock.now() }).where(eq(taskReviewCycles.id, created.id));
  return { ...world, clock, current, until, sessions, messagesTo, advanceBase, retry };
}
