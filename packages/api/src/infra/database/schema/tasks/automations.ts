import { check, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projects, users } from "../../schema";
import { taskPublications } from "./publications";
import { tasks } from "./records";

export const taskAutomations = pgTable("task_automations", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "restrict" }),
  hostId: text("host_id").notNull(),
  startedBy: uuid("started_by").notNull().references(() => users.id, { onDelete: "restrict" }),
  state: text("state").notNull().default("running"),
  stage: text("stage").notNull(),
  config: jsonb("config").notNull(),
  stageRules: jsonb("stage_rules").notNull(),
  stageRetries: integer("stage_retries").notNull().default(0),
  sequence: integer("sequence").notNull().default(0),
  pauseCode: text("pause_code"),
  pauseReason: text("pause_reason"),
  pausedBy: uuid("paused_by").references(() => users.id, { onDelete: "set null" }),
  publicationId: uuid("publication_id").references(() => taskPublications.id, { onDelete: "set null" }),
  revision: integer("revision").notNull().default(1),
  requestKey: uuid("request_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
}, (table) => [
  check("task_automations_state_check", sql`${table.state} in ('running','paused','completed','cancelled')`),
  check("task_automations_stage_check", sql`${table.stage} in ('execution','review','qa','regression','publication')`),
  check("task_automations_pause_code_check", sql`${table.pauseCode} is null or ${table.pauseCode} in ('operator','caveats','round_limit','criteria_blocked','stage_failed','usage_limit','stage_stopped','plan_waiting','work_changed','map_pending')`),
  check("task_automations_revision_check", sql`${table.revision} >= 1`),
  check("task_automations_stage_retries_check", sql`${table.stageRetries} >= 0`),
  check("task_automations_sequence_check", sql`${table.sequence} >= 0`),
  check("task_automations_pause_state_check", sql`(${table.state} = 'paused') = (${table.pauseCode} is not null)`),
  check("task_automations_paused_by_check", sql`${table.pausedBy} is null or ${table.pauseCode} = 'operator'`),
  uniqueIndex("task_automations_task_active_unique").on(table.taskId).where(sql`${table.state} in ('running','paused')`),
  uniqueIndex("task_automations_started_by_request_key_unique").on(table.startedBy, table.requestKey),
  index("task_automations_host_state_idx").on(table.hostId, table.state),
]);

export const taskAutomationEvents = pgTable("task_automation_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  automationId: uuid("automation_id").notNull().references(() => taskAutomations.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  stage: text("stage").notNull(),
  round: integer("round"),
  detail: text("detail"),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("task_automation_events_kind_check", sql`${table.kind} in ('accepted','fix_requested','retried','paused','resumed','config_changed')`),
  check("task_automation_events_stage_check", sql`${table.stage} in ('execution','review','qa','regression','publication')`),
  check("task_automation_events_round_check", sql`${table.round} is null or ${table.round} >= 1`),
  check("task_automation_events_detail_check", sql`${table.detail} is null or char_length(${table.detail}) <= 500`),
  index("task_automation_events_automation_created_idx").on(table.automationId, table.createdAt),
]);
