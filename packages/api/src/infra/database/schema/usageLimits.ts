import { check, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { agentAccounts } from "./agentAccounts";
import type { UsageLimitsView } from "../../../application/usage-limits/usageLimitsTypes";

export const agentUsageLimits = pgTable("agent_usage_limits", {
  id: uuid("id").defaultRandom().primaryKey(),
  hostId: text("host_id").notNull(),
  provider: text("provider").notNull(),
  accountId: uuid("account_id").references(() => agentAccounts.id, { onDelete: "cascade" }),
  limits: jsonb("limits").$type<UsageLimitsView>(),
  readAt: timestamp("read_at", { withTimezone: true }),
  failedAt: timestamp("failed_at", { withTimezone: true }),
  failure: text("failure"),
}, (table) => [
  check("agent_usage_limits_provider_check", sql`${table.provider} in ('claude','codex')`),
  uniqueIndex("agent_usage_limits_account_unique").on(table.accountId).where(sql`${table.accountId} is not null`),
  uniqueIndex("agent_usage_limits_default_unique").on(table.hostId, table.provider).where(sql`${table.accountId} is null`),
]);
