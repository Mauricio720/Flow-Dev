import { boolean, check, index, jsonb, pgTable, primaryKey, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users } from "../schema";
import { tasks } from "./tasks/records";

export const userNotificationChannels = pgTable("user_notification_channels", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  channel: text("channel").notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  waitingEnabled: boolean("notify_waiting").default(true).notNull(),
  completedEnabled: boolean("notify_completed").default(true).notNull(),
  failuresEnabled: boolean("notify_failures").default(true).notNull(),
  lastFailureAt: timestamp("last_failure_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [primaryKey({ name: "user_notification_channels_pk", columns: [table.userId, table.channel] }), check("user_notification_channels_channel_check", sql`${table.channel} in ('email','app','telegram')`)]);

export const notificationInbox = pgTable("notification_inbox", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").references(() => tasks.id, { onDelete: "cascade" }),
  projectId: uuid("project_id"),
  kind: text("kind").notNull(),
  occurrenceKey: text("occurrence_key").notNull(),
  refs: jsonb("refs").notNull().default({}),
  content: jsonb("content").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
}, (table) => [unique("notification_inbox_user_occurrence_unique").on(table.userId, table.occurrenceKey), index("notification_inbox_user_created_idx").on(table.userId, table.createdAt.desc()), index("notification_inbox_unread_idx").on(table.userId).where(sql`${table.readAt} is null`)]);
