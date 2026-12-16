import { sql } from "drizzle-orm";
import type { UsageLimitsTarget } from "../../../../application/usage-limits/usageLimitsDao";
import type { UsageLimitsView } from "../../../../application/usage-limits/usageLimitsTypes";
import type { Database } from "../../client";
import { agentUsageLimits } from "../../schema";

function conflictTarget(target: UsageLimitsTarget) {
  if (target.accountId) return { target: [agentUsageLimits.accountId], targetWhere: sql`${agentUsageLimits.accountId} is not null` };
  return { target: [agentUsageLimits.hostId, agentUsageLimits.provider], targetWhere: sql`${agentUsageLimits.accountId} is null` };
}

export async function upsertRead(database: Database, input: UsageLimitsTarget & { limits: UsageLimitsView; at: Date }) {
  const values = { limits: input.limits, readAt: input.at, failedAt: null, failure: null };
  await database.insert(agentUsageLimits).values({ hostId: input.hostId, provider: input.provider, accountId: input.accountId, ...values }).onConflictDoUpdate({ ...conflictTarget(input), set: values });
}

export async function upsertFailure(database: Database, input: UsageLimitsTarget & { failure: string; at: Date }) {
  const values = { failedAt: input.at, failure: input.failure };
  await database.insert(agentUsageLimits).values({ hostId: input.hostId, provider: input.provider, accountId: input.accountId, ...values }).onConflictDoUpdate({ ...conflictTarget(input), set: values });
}
