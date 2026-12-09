import { boolean, check, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tasks } from "./tasks/records";
import { users } from "../schema";

export const userNotificationSettings = pgTable("user_notification_settings", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  email: text("email"),
  emailConfirmedAt: timestamp("email_confirmed_at", { withTimezone: true }),
  pendingEmail: text("pending_email"),
  pendingTokenHash: text("pending_token_hash"),
  pendingExpiresAt: timestamp("pending_expires_at", { withTimezone: true }),
  unsubscribeTokenHash: text("unsubscribe_token_hash").notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  waitingEnabled: boolean("notify_waiting").default(true).notNull(),
  completedEnabled: boolean("notify_completed").default(true).notNull(),
  failuresEnabled: boolean("notify_failures").default(true).notNull(),
  lastFailureAt: timestamp("last_failure_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [check("user_notification_settings_pending_check", sql`(${table.pendingEmail} is null and ${table.pendingTokenHash} is null and ${table.pendingExpiresAt} is null) or (${table.pendingEmail} is not null and ${table.pendingTokenHash} is not null and ${table.pendingExpiresAt} is not null)`)]);

export const notificationDeliveries = pgTable("notification_deliveries", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").references(() => tasks.id, { onDelete: "cascade" }),
  projectId: uuid("project_id"),
  channel: text("channel").default("email").notNull(),
  kind: text("kind").notNull(),
  occurrenceKey: text("occurrence_key").notNull(),
  refs: jsonb("refs").notNull().default({}),
  content: jsonb("content").notNull().default({}),
  state: text("state").notNull().default("pending"),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  attempts: integer("attempts").notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  providerId: text("provider_id"),
  discardReason: text("discard_reason"),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [unique("notification_deliveries_channel_occurrence_unique").on(table.channel, table.occurrenceKey), index("notification_deliveries_due_idx").on(table.nextAttemptAt).where(sql`${table.state} = 'pending'`), check("notification_deliveries_state_check", sql`${table.state} in ('pending','sent','discarded','failed')`), check("notification_deliveries_attempts_check", sql`${table.attempts} >= 0`), check("notification_deliveries_channel_check", sql`${table.channel} in ('email','telegram')`)]);
