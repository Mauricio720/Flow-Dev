import { bigint, boolean, check, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projects, users } from "../../schema";
import { taskImages } from "./images";
import { taskPlanningDecisions } from "./planning";
import { tasks } from "./records";
import { taskReviewCycles } from "./reviewCycles";
import { taskSessionPlanItems } from "./sessionPlans";
import { agentAccounts } from "../agentAccounts";

type TokenBase = { input: number; cacheRead: number; cacheWrite: number; output: number };

export const taskTerminalSessions = pgTable("task_terminal_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "restrict" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  planningDecisionId: uuid("planning_decision_id").notNull().references(() => taskPlanningDecisions.id, { onDelete: "restrict" }),
  route: text("route").notNull(),
  requestKey: uuid("request_key").notNull(),
  checkoutPath: text("checkout_path").notNull(),
  branch: text("branch"),
  dirty: boolean("dirty").notNull(),
  openedAt: timestamp("opened_at", { withTimezone: true }).defaultNow().notNull(),
  lastSignalAt: timestamp("last_signal_at", { withTimezone: true }).defaultNow().notNull(),
  filesRemovedAt: timestamp("files_removed_at", { withTimezone: true }),
  launchFailedAt: timestamp("launch_failed_at", { withTimezone: true }),
  launchError: text("launch_error"),
  status: text("status").notNull().default("opening"),
  tokenHash: text("token_hash").unique(),
  claudeSessionId: text("claude_session_id"),
  endReason: text("end_reason"),
  activeSkill: text("active_skill"),
  droppedEvents: integer("dropped_events").notNull().default(0),
  startedAt: timestamp("started_at", { withTimezone: true }),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  lastCaptureAt: timestamp("last_capture_at", { withTimezone: true }),
  runtime: text("runtime").notNull().default("terminal"),
  permissionMode: text("permission_mode").notNull().default("bypass"),
  hostId: text("host_id"),
  workerId: text("worker_id"),
  interruptRequestedAt: timestamp("interrupt_requested_at", { withTimezone: true }),
  endRequestedAt: timestamp("end_requested_at", { withTimezone: true }),
  preparedAt: timestamp("prepared_at", { withTimezone: true }),
  purpose: text("purpose").notNull().default("route"),
  planItemId: uuid("plan_item_id").references(() => taskSessionPlanItems.id, { onDelete: "set null" }),
  agent: text("agent").notNull().default("claude"),
  model: text("model"),
  effort: text("effort"),
  agentVersion: text("agent_version"),
  reviewCycleId: uuid("review_cycle_id").references((): AnyPgColumn => taskReviewCycles.id, { onDelete: "set null" }),
  agentAccountId: uuid("agent_account_id").references(() => agentAccounts.id, { onDelete: "restrict" }),
  continuesSessionId: uuid("continues_session_id").references((): AnyPgColumn => taskTerminalSessions.id, { onDelete: "set null" }),
  tokensInput: bigint("tokens_input", { mode: "number" }),
  tokensCacheRead: bigint("tokens_cache_read", { mode: "number" }),
  tokensCacheWrite: bigint("tokens_cache_write", { mode: "number" }),
  tokensOutput: bigint("tokens_output", { mode: "number" }),
  tokensBase: jsonb("tokens_base").$type<TokenBase>(),
  tokensAt: timestamp("tokens_at", { withTimezone: true }),
}, (table) => [
  check("task_terminal_sessions_route_check", sql`${table.route} in ('direct_execution','tech_spec','prd')`),
  check("task_terminal_sessions_status_check", sql`${table.status} in ('opening','running','waiting','unconfirmed','ended','launch_failed','asking','interrupted')`),
  check("task_terminal_sessions_runtime_check", sql`${table.runtime} in ('terminal','flow_dev')`),
  check("task_terminal_sessions_permission_mode_check", sql`${table.permissionMode} in ('bypass','accept_edits','ask_all')`),
  check("task_terminal_sessions_purpose_check", sql`${table.purpose} in ('route','generate_tasks','plan_item','review','review_execute','publish','qa','qa_execute','manual_test','execution_review','regression','regression_execute','map_reconciliation')`),
  check("task_terminal_sessions_agent_check", sql`${table.agent} in ('claude','codex')`),
  uniqueIndex("task_terminal_sessions_request_key_unique").on(table.userId, table.requestKey),
  index("task_terminal_sessions_task_opened_idx").on(table.taskId, table.openedAt.desc()),
  index("task_terminal_sessions_host_status_idx").on(table.hostId, table.status).where(sql`${table.runtime} = 'flow_dev'`),
  index("task_terminal_sessions_plan_item_idx").on(table.planItemId, table.openedAt).where(sql`${table.planItemId} is not null`),
  uniqueIndex("task_terminal_sessions_continues_unique").on(table.continuesSessionId).where(sql`${table.continuesSessionId} is not null`),
]);

export const taskTerminalAttachments = pgTable("task_terminal_attachments", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  sessionId: uuid("session_id").references(() => taskTerminalSessions.id, { onDelete: "cascade" }),
  origin: text("origin").notNull(),
  taskImageId: uuid("task_image_id").references(() => taskImages.id, { onDelete: "set null" }),
  originalName: text("original_name").notNull(),
  storedName: text("stored_name").notNull(),
  contentType: text("content_type").notNull(),
  byteSize: integer("byte_size").notNull(),
  sha256: text("sha256").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("task_terminal_attachments_origin_check", sql`${table.origin} in ('upload','issue_image')`),
  check("task_terminal_attachments_name_check", sql`char_length(${table.originalName}) between 1 and 255`),
  check("task_terminal_attachments_size_check", sql`${table.byteSize} between 1 and 10485760`),
  uniqueIndex("task_terminal_attachments_staged_sha_unique").on(table.userId, table.taskId, table.sha256).where(sql`${table.sessionId} is null`),
  index("task_terminal_attachments_session_idx").on(table.sessionId),
]);
