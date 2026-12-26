import { vi } from "vitest";
import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { FAKE_SCRIPT_VARIABLE } from "../src/infra/terminal/terminalPorts";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import type { ScriptedRuntimeOptions } from "../src/infra/terminal/scriptedSessionRuntime";
import type { WorkerOverrides } from "../src/infra/sessionWorkerComposition";
import { APPROVING, IDLE, type Scripts } from "./automation-live-scripts";
import { publishableClone, worktreeOf } from "./automation-live-git";
import { liveActions } from "./automation-live-actions";
import { liveReads } from "./automation-live-reads";
import { AGENT, controllers, worldConfig } from "./automation-world-support";
import { seedStoredPlan, seedTaskSet } from "./plan-support";
import { workerWorld } from "./session-worker-support";
import { setChoice } from "./worktree-support";

export const QA_AGENTS = { qa: AGENT, executor: AGENT };
export const PLAN_TASK_IDS = ["task_01", "task_02"];
export const DONE = Object.fromEntries(PLAN_TASK_IDS.map((id) => [id, "completed"]));
export const liveConfig = { ...worldConfig, publication: { choice: AGENT, baseBranch: "development" } };

export type LiveOptions = { scripts?: Scripts; resume?: Scripts; statuses?: Record<string, string>; items?: { taskIds: string[] }[] | null; overrides?: Partial<WorkerOverrides> };

export async function liveWorld(options: LiveOptions = {}) {
  const scripts: Scripts = { ...APPROVING, ...options.scripts };
  const base = await workerWorld({ script: purposeScripts(scripts), resumeScript: purposeScripts({ ...scripts, ...options.resume }) }, { permissions: undefined, tools: { has: async () => true }, ...options.overrides });
  for (const [name, value] of Object.entries({ ...base.harness.env, [FAKE_SCRIPT_VARIABLE]: base.clone })) vi.stubEnv(name, value);
  await publishableClone(base.clone);
  await setChoice(base.setup, "worktree");
  await seedTaskSet(base, { ids: PLAN_TASK_IDS, statuses: options.statuses });
  if (options.items !== null) await seedStoredPlan(base, { items: options.items ?? PLAN_TASK_IDS.map((id) => ({ taskIds: [id] })) });
  base.clock.advance(Math.max(0, Date.now() - base.clock.now().getTime()));
  await base.worker.supervisor.beat();
  const world = { ...base, ...controllers(base), worktree: worktreeOf(base.clone), scripts };
  const reads = liveReads(world);
  return { ...world, ...reads, ...liveActions({ ...world, ...reads }) };
}

export type LiveWorld = Awaited<ReturnType<typeof liveWorld>>;

export async function closeLiveWorld() {
  vi.unstubAllEnvs();
  await closeTaskFixture();
  await cleanupTerminalFolders();
}

export const held = (steps: ScriptStep[]): ScriptStep[] => [{ kind: "wait_message" }, ...steps];

function purposeScripts(scripts: Scripts): NonNullable<ScriptedRuntimeOptions["script"]> {
  const opened = new Map<string, string[]>();
  return ({ sessionId, purpose }: ScriptContext) => {
    const sessions = opened.get(purpose) ?? [];
    if (!sessions.includes(sessionId)) opened.set(purpose, [...sessions, sessionId]);
    return scripts[purpose]?.(opened.get(purpose)!.indexOf(sessionId)) ?? IDLE;
  };
}
