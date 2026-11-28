import { check, index, integer, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projects, users } from "../../schema";
import { tasks } from "./records";
import { taskTerminalSessions } from "./terminal";

export const taskPublications = pgTable("task_publications", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "restrict" }),
  hostId: text("host_id").notNull(),
  startedBy: uuid("started_by").notNull().references(() => users.id, { onDelete: "restrict" }),
  requestKey: uuid("request_key").notNull(),
  sessionId: uuid("session_id").references(() => taskTerminalSessions.id, { onDelete: "set null" }),
  agent: text("agent").notNull(),
  model: text("model").notNull(),
  effort: text("effort").notNull(),
  branch: text("branch").notNull(),
  baseBranch: text("base_branch").notNull(),
  issueReference: text("issue_reference").notNull(),
  state: text("state").notNull().default("publishing"),
  prUrl: text("pr_url"),
  reason: text("reason"),
  report: text("report"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  revision: integer("revision").notNull().default(1),
}, (table) => [
  check("task_publications_agent_check", sql`${table.agent} in ('claude','codex')`),
  check("task_publications_model_check", sql`char_length(${table.model}) between 1 and 64`),
  check("task_publications_effort_check", sql`char_length(${table.effort}) between 1 and 64`),
  check("task_publications_branch_check", sql`char_length(${table.branch}) between 1 and 255`),
  check("task_publications_base_branch_check", sql`char_length(${table.baseBranch}) between 1 and 255`),
  check("task_publications_issue_reference_check", sql`${table.issueReference} in ('closes','refs')`),
  check("task_publications_state_check", sql`${table.state} in ('publishing','opened','blocked')`),
  check("task_publications_reason_check", sql`${table.reason} is null or char_length(${table.reason}) <= 500`),
  check("task_publications_report_check", sql`${table.report} is null or octet_length(${table.report}) <= 16384`),
  check("task_publications_revision_check", sql`${table.revision} >= 1`),
  unique("task_publications_started_by_request_key_unique").on(table.startedBy, table.requestKey),
  uniqueIndex("task_publications_task_publishing_unique").on(table.taskId).where(sql`${table.state} = 'publishing'`),
  index("task_publications_host_state_idx").on(table.hostId, table.state),
]);
