import { DrizzleAccountFailoverDao } from "../src/infra/database/dao/agent-accounts/drizzleAccountFailoverDao";
import { DrizzleAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleTaskAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { DrizzleUsageLimitsDao } from "../src/infra/database/dao/usage-limits/drizzleUsageLimitsDao";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import type { PlanningSetup } from "./planning-support";

export const FAILOVER_NOW = new Date("2026-11-23T14:32:00Z");
export const RESET_AFTER_NOW = "2026-11-23T16:00:00.000Z";
export const RESET_BEFORE_NOW = "2026-11-23T13:00:00.000Z";

export type Reading = { accountId: string | null; percent: number; resetsAt?: string | null; provider?: "claude" | "codex" };

export async function seedLoggedInAccount(setup: PlanningSetup, label: string, provider: "claude" | "codex" = "claude") {
  const accounts = new DrizzleAgentAccountDao(setup.database);
  const account = await accounts.insert({ ownerUserId: setup.ownerId, hostId: machineIdentity(), provider, label });
  await accounts.saveCheck({ id: account.id, status: "logged_in", identity: null, plan: null, checkedAt: FAILOVER_NOW });
  return account;
}

export async function seedReading(setup: PlanningSetup, reading: Reading) {
  const window = { label: "Janela de 5 h", usedPercent: reading.percent, resetsAt: reading.resetsAt === undefined ? RESET_AFTER_NOW : reading.resetsAt, minutes: 300 };
  const target = { hostId: machineIdentity(), provider: reading.provider ?? "claude", accountId: reading.accountId };
  await new DrizzleUsageLimitsDao(setup.database).saveRead({ ...target, limits: { available: true, windows: [window], extra: null }, at: new Date(FAILOVER_NOW.getTime() - 60_000) });
}

export async function chooseAccount(setup: PlanningSetup, accountId: string) {
  await new DrizzleTaskAgentAccountDao(setup.database).set({ taskId: setup.taskId, provider: "claude", accountId, chosenBy: setup.ownerId, version: 0 });
}

export async function enableFailover(setup: PlanningSetup, enabled = true) {
  await new DrizzleAccountFailoverDao(setup.database).save({ taskId: setup.taskId, enabled, version: 0, userId: setup.ownerId });
}
