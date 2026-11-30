import { boolean, check, integer, pgTable, text, timestamp, unique, uniqueIndex, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { taskReviewCycles } from "./reviewCycles";
import { taskTerminalSessions } from "./terminal";

export const taskReviewFixLabels = pgTable("task_review_fix_labels", {
  id: uuid("id").defaultRandom().primaryKey(),
  cycleId: uuid("cycle_id").notNull().references(() => taskReviewCycles.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  agent: text("agent").notNull(),
  model: text("model").notNull(),
  effort: text("effort").notNull(),
  chosen: boolean("chosen").notNull().default(false),
  sessionId: uuid("session_id").references((): AnyPgColumn => taskTerminalSessions.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("task_review_fix_labels_label_check", sql`char_length(${table.label}) between 1 and 32`),
  check("task_review_fix_labels_agent_check", sql`${table.agent} in ('claude','codex')`),
  check("task_review_fix_labels_model_check", sql`char_length(${table.model}) between 1 and 64`),
  check("task_review_fix_labels_effort_check", sql`char_length(${table.effort}) between 1 and 64`),
  unique("task_review_fix_labels_cycle_label_unique").on(table.cycleId, table.label),
]);

export const taskReviewFixBatches = pgTable("task_review_fix_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  cycleId: uuid("cycle_id").notNull().references(() => taskReviewCycles.id, { onDelete: "cascade" }),
  round: integer("round").notNull(),
  position: integer("position").notNull(),
  number: integer("number"),
  label: text("label").notNull(),
  complexity: text("complexity"),
  findings: text("findings").notNull(),
  state: text("state").notNull().default("pending"),
  sessionId: uuid("session_id").references((): AnyPgColumn => taskTerminalSessions.id, { onDelete: "set null" }),
  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (table) => [
  check("task_review_fix_batches_round_check", sql`${table.round} >= 1`),
  check("task_review_fix_batches_position_check", sql`${table.position} >= 1`),
  check("task_review_fix_batches_number_check", sql`${table.number} is null or ${table.number} >= 1`),
  check("task_review_fix_batches_complexity_check", sql`${table.complexity} is null or ${table.complexity} in ('low','medium','high','critical')`),
  check("task_review_fix_batches_findings_check", sql`char_length(${table.findings}) <= 200`),
  check("task_review_fix_batches_state_check", sql`${table.state} in ('pending','running','done','skipped')`),
  unique("task_review_fix_batches_cycle_round_position_unique").on(table.cycleId, table.round, table.position),
  uniqueIndex("task_review_fix_batches_running_cycle_unique").on(table.cycleId).where(sql`${table.state} = 'running'`),
]);
