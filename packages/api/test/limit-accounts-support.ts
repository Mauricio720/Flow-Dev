import type { AgentAccountHome } from "../src/application/agent-accounts/agentAccountHome";
import { SessionAccountGate } from "../src/application/services/terminal/sessionAccountGate";
import { DrizzleAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleAgentAccountDao";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import type { PlanningSetup } from "./planning-support";
import { chooseAccount, enableFailover, seedLoggedInAccount, seedReading } from "./work-account-failover-support";

export const FUTURE_RESET = "2026-11-23T20:00:00.000Z";
const EXHAUSTED_PERCENT = 100;

export type AccountSetupOptions = { enabled?: boolean; percents?: [number, number, number] };

export async function accountSetup(setup: PlanningSetup, { enabled = true, percents = [0, 40, 85] }: AccountSetupOptions = {}) {
  const accounts = new DrizzleAgentAccountDao(setup.database);
  const [pessoal, trabalho, extra] = [await seedLoggedInAccount(setup, "Pessoal"), await seedLoggedInAccount(setup, "Trabalho"), await seedLoggedInAccount(setup, "Extra")];
  await chooseAccount(setup, pessoal.id);
  if (enabled) await enableFailover(setup);
  for (const [index, account] of [pessoal, trabalho, extra].entries()) await seedReading(setup, { accountId: account.id, percent: percents[index]!, resetsAt: FUTURE_RESET });
  await seedReading(setup, { accountId: null, percent: EXHAUSTED_PERCENT, resetsAt: FUTURE_RESET });
  const loggedOut = new Set<string>();
  const home: AgentAccountHome = { pathOf: ({ id }) => `/accounts/${id}`, ensure: async ({ id }) => `/accounts/${id}`, logoutAndDelete: async () => ({ logout: "ok" }) };
  const inspector = { inspect: async ({ home: path }: { home: string }) => ({ status: loggedOut.has(path) ? "logged_out" as const : "logged_in" as const, identity: null, plan: null, detail: null }) };
  const gate = new SessionAccountGate({ accounts, home, inspector: inspector as never, hostId: machineIdentity() });
  const logOut = (accountId: string) => loggedOut.add(`/accounts/${accountId}`);
  return { pessoal, trabalho, extra, gate, logOut };
}
