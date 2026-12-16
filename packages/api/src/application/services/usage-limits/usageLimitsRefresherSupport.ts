import type { LoggedInAccount, UsageLimitsDao } from "../../usage-limits/usageLimitsDao";
import type { UsageLimitsProbe } from "../../usage-limits/usageLimitsProbe";
import type { UsageLimitsView, UsageProvider } from "../../usage-limits/usageLimitsTypes";
import type { SessionLogFields } from "../terminal/sessionLog";
import { UsageLimitsRefresher } from "./usageLimitsRefresher";

export const HOST = "host-1";
export const VIEW: UsageLimitsView = { available: true, windows: [{ label: "Semana", usedPercent: 18, resetsAt: null, minutes: 10_080 }], extra: null };

export type ProbeCall = { provider: UsageProvider; home: string | null };
export type SavedRead = { provider: UsageProvider; accountId: string | null };
export type SavedFailure = SavedRead & { failure: string };

export function memoryDao(accounts: LoggedInAccount[]) {
  const reads: SavedRead[] = [];
  const failures: SavedFailure[] = [];
  const dao: UsageLimitsDao = {
    saveRead: async (input) => { reads.push({ provider: input.provider, accountId: input.accountId }); },
    saveFailure: async (input) => { failures.push({ provider: input.provider, accountId: input.accountId, failure: input.failure }); },
    listForOwner: async () => [],
    listForAccounts: async () => [],
    listLoggedInAccounts: async () => accounts,
  };
  return { dao, reads, failures };
}

export function recordingProbe(behavior: (call: ProbeCall) => Promise<UsageLimitsView> = async () => VIEW) {
  const calls: ProbeCall[] = [];
  const state = { open: 0, maxOpen: 0 };
  const probe: UsageLimitsProbe = {
    read: async (input) => {
      calls.push({ provider: input.provider, home: input.home });
      state.open += 1;
      state.maxOpen = Math.max(state.maxOpen, state.open);
      try { return await behavior(input); } finally { state.open -= 1; }
    },
  };
  return { probe, calls, state };
}

export function buildRefresher(input: { accounts: LoggedInAccount[]; probe: UsageLimitsProbe; missing?: string[] }) {
  const memory = memoryDao(input.accounts);
  const logs: Array<{ event: string; fields: SessionLogFields }> = [];
  const log = { info: (event: string, fields: SessionLogFields = {}) => { logs.push({ event, fields }); }, error: (event: string, fields: SessionLogFields = {}) => { logs.push({ event, fields }); } };
  const tools = { has: async (binary: string) => !(input.missing ?? []).includes(binary) };
  const home = { pathOf: ({ id }: { id: string }) => `/accounts/${id}` };
  let tick = 0;
  const now = () => new Date(Date.UTC(2026, 11, 16, 16, 0, 0) + (tick += 50));
  const refresher = new UsageLimitsRefresher({ limits: memory.dao, home, tools, hostId: HOST, probes: { claude: input.probe, codex: input.probe }, now, log });
  return { refresher, logs, ...memory };
}
