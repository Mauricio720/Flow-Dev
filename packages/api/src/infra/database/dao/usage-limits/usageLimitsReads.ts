import { and, eq, inArray, isNull, or, type SQL } from "drizzle-orm";
import type { LoggedInAccount, UsageLimitsRow } from "../../../../application/usage-limits/usageLimitsDao";
import type { UsageProvider } from "../../../../application/usage-limits/usageLimitsTypes";
import type { Database } from "../../client";
import { agentAccounts, agentUsageLimits } from "../../schema";

const LOGGED_IN_STATUS = "logged_in";

function toRow(row: typeof agentUsageLimits.$inferSelect): UsageLimitsRow {
  return { accountId: row.accountId, provider: row.provider as UsageProvider, limits: row.limits, readAt: row.readAt, failedAt: row.failedAt, failure: row.failure };
}

async function selectRows(database: Database, accountFilter: SQL, hostId: string) {
  const defaults = and(isNull(agentUsageLimits.accountId), eq(agentUsageLimits.hostId, hostId));
  const rows = await database.select({ row: agentUsageLimits }).from(agentUsageLimits).leftJoin(agentAccounts, eq(agentAccounts.id, agentUsageLimits.accountId)).where(or(defaults, and(accountFilter, isNull(agentAccounts.removedAt), eq(agentAccounts.hostId, hostId)))).orderBy(agentUsageLimits.provider);
  return rows.map(({ row }) => toRow(row));
}

export function readForOwner(database: Database, input: { ownerId: string; hostId: string }) {
  return selectRows(database, eq(agentAccounts.ownerUserId, input.ownerId), input.hostId);
}

export async function readForAccounts(database: Database, input: { accountIds: string[]; hostId: string }) {
  return selectRows(database, inArray(agentAccounts.id, input.accountIds), input.hostId);
}

export async function readLoggedInAccounts(database: Database, hostId: string): Promise<LoggedInAccount[]> {
  const rows = await database.select({ id: agentAccounts.id, provider: agentAccounts.provider }).from(agentAccounts).where(and(eq(agentAccounts.hostId, hostId), eq(agentAccounts.status, LOGGED_IN_STATUS), isNull(agentAccounts.removedAt))).orderBy(agentAccounts.createdAt);
  return rows.map((row) => ({ id: row.id, provider: row.provider as UsageProvider }));
}
