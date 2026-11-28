import { check, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users } from "../../schema";
import { taskArtifacts } from "./artifacts";
import { taskPlanningDecisions } from "./planning";
import { tasks } from "./records";
import { taskTerminalSessions } from "./terminal";

export const taskAcceptanceCriteria = pgTable("task_acceptance_criteria", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "restrict" }),
  planningDecisionId: uuid("planning_decision_id").notNull().references(() => taskPlanningDecisions.id, { onDelete: "restrict" }),
  sessionId: uuid("session_id").notNull().references(() => taskTerminalSessions.id, { onDelete: "cascade" }),
  path: text("path").notNull(),
  artifactId: uuid("artifact_id").notNull().references(() => taskArtifacts.id, { onDelete: "restrict" }),
  artifactVersion: integer("artifact_version").notNull(),
  status: text("status").notNull().default("pending"),
  adjustment: text("adjustment"),
  decidedByUserId: uuid("decided_by_user_id").references(() => users.id, { onDelete: "restrict" }),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  decisionRequestKey: uuid("decision_request_key"),
  proposedAt: timestamp("proposed_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("task_acceptance_criteria_path_check", sql`${table.path} ~ '^docs/specs/[a-z0-9-]{1,60}/criterios\\.md$'`),
  check("task_acceptance_criteria_artifact_version_check", sql`${table.artifactVersion} >= 1`),
  check("task_acceptance_criteria_status_check", sql`${table.status} in ('pending','approved','adjust_requested')`),
  check("task_acceptance_criteria_adjustment_check", sql`(${table.status} = 'adjust_requested' and ${table.adjustment} is not null and char_length(btrim(${table.adjustment})) >= 1 and char_length(${table.adjustment}) <= 2000) or (${table.status} <> 'adjust_requested' and ${table.adjustment} is null)`),
  check("task_acceptance_criteria_decision_check", sql`(${table.status} = 'pending' and ${table.decidedByUserId} is null and ${table.decidedAt} is null and ${table.decisionRequestKey} is null) or (${table.status} in ('approved','adjust_requested') and ${table.decidedByUserId} is not null and ${table.decidedAt} is not null and ${table.decisionRequestKey} is not null)`),
  uniqueIndex("task_acceptance_criteria_session_pending_unique").on(table.sessionId).where(sql`${table.status} = 'pending'`),
  uniqueIndex("task_acceptance_criteria_decision_approved_unique").on(table.planningDecisionId).where(sql`${table.status} = 'approved'`),
  index("task_acceptance_criteria_task_proposed_idx").on(table.taskId, table.proposedAt),
]);
