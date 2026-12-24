import { HOLD, LIMIT_IN_TURN } from "./session-limit-switch-support";
import { accountSetup, type AccountSetupOptions } from "./limit-accounts-support";
import { completeTask, planRunWorkerWorld } from "./plan-run-step-support";
import { cycle } from "./session-worker-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

export const TWO_ITEMS = [{ taskIds: ["task_01"] }, { taskIds: ["task_02"] }];

type PlanScripts = ScriptStep[][];

export async function planRunWithAccounts(scripts: PlanScripts, options: AccountSetupOptions = {}) {
  const world = await planRunWorkerWorld((_context, index) => scripts[index] ?? HOLD, TWO_ITEMS);
  const accounts = await accountSetup(world.setup, options);
  world.worker = world.build({ accountGate: accounts.gate });
  return Object.assign(world, accounts);
}

export const LIMIT_THEN_COMPLETE: PlanScripts = [LIMIT_IN_TURN, completeTask("01"), completeTask("02")];

const MAX_TICKS = 20;
const TICK_PAUSE_MS = 20;

export async function tickUntilDone(world: Awaited<ReturnType<typeof planRunWithAccounts>>, done: () => Promise<boolean>) {
  for (let tick = 0; tick < MAX_TICKS; tick += 1) {
    await cycle(world);
    if (await done()) return true;
    await new Promise((resolve) => setTimeout(resolve, TICK_PAUSE_MS));
  }
  return false;
}
