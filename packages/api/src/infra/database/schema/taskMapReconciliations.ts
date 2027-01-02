import { check, index, integer, jsonb, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projects, users } from "../schema";
import { taskTerminalSessions } from "./tasks/terminal";
import { tasks } from "./tasks/records";
import { taskMapLinks } from "./taskMapLinks";

export const taskMapReconciliations = pgTable("task_map_reconciliations", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "restrict" }),
  codeTree: text("code_tree").notNull(),
  state: text("state").notNull().default("open"),
  notes: text("notes").notNull().default(""),
  concludedBy: uuid("concluded_by").references(() => users.id, { onDelete: "set null" }),
  concludedAt: timestamp("concluded_at", { withTimezone: true }),
  revisionFrom: integer("revision_from").notNull(),
  revisionTo: integer("revision_to"),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("task_map_reconciliations_state_check", sql`${table.state} in ('open','concluded')`),
  check("task_map_reconciliations_revision_check", sql`${table.revisionFrom} >= 0 and (${table.revisionTo} is null or ${table.revisionTo} >= ${table.revisionFrom})`),
  check("task_map_reconciliations_version_check", sql`${table.version} >= 1`),
  unique("task_map_reconciliations_task_code_unique").on(table.taskId, table.codeTree),
  index("task_map_reconciliations_project_state_idx").on(table.projectId, table.state),
]);

export const taskMapProposalRuns = pgTable("task_map_proposal_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  reconciliationId: uuid("reconciliation_id").notNull().references(() => taskMapReconciliations.id, { onDelete: "cascade" }),
  linkIds: uuid("link_ids").array(),
  request: text("request").notNull(),
  requestKey: uuid("request_key"),
  requestedBy: uuid("requested_by").references(() => users.id, { onDelete: "set null" }),
  hostId: text("host_id").notNull(),
  sessionId: uuid("session_id").references(() => taskTerminalSessions.id, { onDelete: "set null" }),
  itemReferences: jsonb("item_references").notNull().default([]),
  agent: text("agent").notNull(),
  model: text("model").notNull(),
  effort: text("effort"),
  state: text("state").notNull().default("queued"),
  reason: text("reason"),
  revision: integer("revision").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("task_map_proposal_runs_state_check", sql`${table.state} in ('queued','generating','ready','failed')`),
  check("task_map_proposal_runs_agent_check", sql`${table.agent} in ('claude','codex')`),
  check("task_map_proposal_runs_revision_check", sql`${table.revision} >= 1`),
  uniqueIndex("task_map_proposal_runs_active_unique").on(table.reconciliationId).where(sql`${table.state} in ('queued','generating')`),
  uniqueIndex("task_map_proposal_runs_request_key_unique").on(table.reconciliationId, table.requestKey).where(sql`${table.requestKey} is not null`),
]);

export const taskMapProposals = pgTable("task_map_proposals", {
  id: uuid("id").defaultRandom().primaryKey(),
  reconciliationId: uuid("reconciliation_id").notNull().references(() => taskMapReconciliations.id, { onDelete: "cascade" }),
  linkId: uuid("link_id").notNull().references(() => taskMapLinks.id, { onDelete: "cascade" }),
  outcome: text("outcome"),
  operations: jsonb("operations").notNull().default([]),
  itemVersions: jsonb("item_versions").notNull().default({}),
  removal: jsonb("removal"),
  explanation: text("explanation"),
  decision: text("decision"),
  decisionReason: text("decision_reason"),
  decidedBy: uuid("decided_by").references(() => users.id, { onDelete: "set null" }),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  settledAt: timestamp("settled_at", { withTimezone: true }),
  version: integer("version").notNull().default(1),
}, (table) => [
  check("task_map_proposals_outcome_check", sql`${table.outcome} is null or ${table.outcome} in ('created','changed','unchanged','removed')`),
  check("task_map_proposals_decision_check", sql`${table.decision} is null or ${table.decision} in ('accepted','rejected','unchanged')`),
  check("task_map_proposals_decision_reason_check", sql`${table.decision} not in ('rejected','unchanged') or char_length(trim(coalesce(${table.decisionReason}, ''))) > 0`),
  check("task_map_proposals_version_check", sql`${table.version} >= 1`),
  unique("task_map_proposals_reconciliation_link_unique").on(table.reconciliationId, table.linkId),
]);
