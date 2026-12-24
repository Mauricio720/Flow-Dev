import type { UsageLimitsView } from "../src/application/usage-limits/usageLimitsTypes";
import { AssignedIssueError } from "../src/application/services/assigned-issues/assignedIssueErrors";
import { CODEX_MISSING } from "../src/application/services/terminal/codexCatalogRules";
import { UsageLimitsService } from "../src/application/services/usage-limits/usageLimitsService";
import { UsageLimitsController } from "../src/controllers/usageLimitsController";
import { DrizzleAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleTaskAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleUsageLimitsDao } from "../src/infra/database/dao/usage-limits/drizzleUsageLimitsDao";
import { createAgentAccountsRouter } from "../src/routers/agentAccounts";
import { createWorkAccountsRouter } from "../src/routers/workAccounts";
import { executionWorld } from "./terminal-execution-support";

export const HOST = "host-h";
export const READ_AT = new Date("2026-12-16T16:02:00.000Z");
export const FAILED_AT = new Date("2026-12-16T16:04:00.000Z");
export const limitsOf = (usedPercent: number): UsageLimitsView => ({ available: true, windows: [{ label: "Semana", usedPercent, resetsAt: null, minutes: 10_080 }], extra: null });

export async function limitsWorld() {
  const world = await executionWorld();
  const { setup } = world;
  const accounts = new DrizzleAgentAccountDao(setup.database);
  const limits = new DrizzleUsageLimitsDao(setup.database);
  const choices = new DrizzleTaskAgentAccountDao(setup.database);
  const hosts = new DrizzleSessionHostDao(setup.database);
  const authorization = { requireOperate: async ({ actorId }: { actorId: string }) => { if (actorId !== setup.ownerId) throw new AssignedIssueError("operator_required"); } } as never;
  const service = new UsageLimitsService({ limits, accounts, choices, hosts, sessions: new DrizzleTerminalSessionDao(setup.database), authorization, hostId: HOST });
  const controller = new UsageLimitsController(service);
  const principal = (userId: string) => ({ principal: { userId, sessionId: setup.sessionId }, requestId: "usage-limits" });
  const owner = createAgentAccountsRouter(undefined, controller).createCaller(principal(setup.ownerId));
  const other = createAgentAccountsRouter(undefined, controller).createCaller(principal(setup.readerId));
  const work = (userId: string) => createWorkAccountsRouter(undefined, controller).createCaller(principal(userId));
  const account = async (input: { label: string; provider: "claude" | "codex"; status?: "logged_in" | "logged_out"; ownerId?: string }) => {
    const created = await accounts.insert({ ownerUserId: input.ownerId ?? setup.ownerId, hostId: HOST, provider: input.provider, label: input.label });
    await accounts.saveCheck({ id: created.id, status: input.status ?? "logged_in", identity: null, plan: null, checkedAt: READ_AT });
    return created;
  };
  const codexMissing = async () => {
    await hosts.beat({ hostId: HOST, workerId: "usage-limits", heartbeatAt: READ_AT });
    await hosts.publishCodexStatus({ hostId: HOST, status: { available: false, reason: CODEX_MISSING, version: null, models: [], refreshedAt: READ_AT.toISOString() } });
  };
  return { world, setup, accounts, limits, choices, hosts, controller, owner, other, work, account, codexMissing };
}
