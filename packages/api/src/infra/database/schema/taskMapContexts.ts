import { check, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { taskOperations } from "./tasks/operations";
import { taskTerminalSessions } from "./tasks/terminal";
import { tasks } from "./tasks/records";

export const taskMapContexts = pgTable("task_map_contexts", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  number: integer("number").notNull(),
  contentHash: text("content_hash").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("task_map_contexts_number_check", sql`${table.number} >= 1`),
  check("task_map_contexts_hash_check", sql`${table.contentHash} ~ '^[0-9a-f]{64}$'`),
  unique("task_map_contexts_task_number_unique").on(table.taskId, table.number),
  unique("task_map_contexts_task_hash_unique").on(table.taskId, table.contentHash),
]);

export const taskMapContextDeliveries = pgTable("task_map_context_deliveries", {
  id: uuid("id").defaultRandom().primaryKey(),
  contextId: uuid("context_id").notNull().references(() => taskMapContexts.id, { onDelete: "cascade" }),
  sessionId: uuid("session_id").references(() => taskTerminalSessions.id, { onDelete: "cascade" }),
  operationId: uuid("operation_id").references(() => taskOperations.id, { onDelete: "cascade" }),
  missingGuides: text("missing_guides").array().notNull().default([]),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("task_map_context_deliveries_destination_check", sql`(${table.sessionId} is not null)::integer + (${table.operationId} is not null)::integer = 1`),
  unique("task_map_context_deliveries_context_session_unique").on(table.contextId, table.sessionId),
  unique("task_map_context_deliveries_context_operation_unique").on(table.contextId, table.operationId),
  index("task_map_context_deliveries_operation_idx").on(table.operationId),
]);
