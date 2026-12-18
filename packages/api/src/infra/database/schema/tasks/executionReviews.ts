import { check, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users } from "../../schema";
import { taskAcceptanceCriteria } from "./acceptanceCriteria";
import { taskArtifacts } from "./artifacts";
import { tasks } from "./records";
import { taskTerminalSessions } from "./terminal";

export const taskExecutionReviews = pgTable("task_execution_reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  executionSessionId: uuid("execution_session_id").notNull().references(() => taskTerminalSessions.id, { onDelete: "cascade" }),
  reviewerMode: text("reviewer_mode").notNull(),
  reviewerAgent: text("reviewer_agent"),
  reviewerModel: text("reviewer_model"),
  reviewerEffort: text("reviewer_effort"),
  reviewerSessionId: uuid("reviewer_session_id").references(() => taskTerminalSessions.id, { onDelete: "set null" }),
  state: text("state").notNull().default("implementing"),
  round: integer("round").notNull().default(0),
  decidedByUserId: uuid("decided_by_user_id").references(() => users.id, { onDelete: "restrict" }),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  decisionRequestKey: uuid("decision_request_key"),
  guidance: text("guidance"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("task_execution_reviews_reviewer_mode_check", sql`${table.reviewerMode} in ('same','other')`),
  check("task_execution_reviews_reviewer_check", sql`(${table.reviewerMode} = 'same' and ${table.reviewerAgent} is null and ${table.reviewerModel} is null and ${table.reviewerEffort} is null) or (${table.reviewerMode} = 'other' and ${table.reviewerAgent} is not null and ${table.reviewerModel} is not null)`),
  check("task_execution_reviews_state_check", sql`${table.state} in ('implementing','reviewing','fixing','blocked','approved','accepted')`),
  check("task_execution_reviews_round_check", sql`${table.round} >= 0`),
  check("task_execution_reviews_guidance_check", sql`${table.guidance} is null or (char_length(btrim(${table.guidance})) >= 1 and char_length(${table.guidance}) <= 2000)`),
  check("task_execution_reviews_decision_check", sql`(${table.decidedByUserId} is null and ${table.decidedAt} is null and ${table.decisionRequestKey} is null and ${table.guidance} is null) or (${table.decidedByUserId} is not null and ${table.decidedAt} is not null and ${table.decisionRequestKey} is not null)`),
  check("task_execution_reviews_accepted_check", sql`${table.state} <> 'accepted' or (${table.decidedByUserId} is not null and ${table.guidance} is null)`),
  uniqueIndex("task_execution_reviews_session_unique").on(table.executionSessionId),
  index("task_execution_reviews_task_idx").on(table.taskId),
]);

export const taskExecutionReviewRounds = pgTable("task_execution_review_rounds", {
  id: uuid("id").defaultRandom().primaryKey(),
  reviewId: uuid("review_id").notNull().references(() => taskExecutionReviews.id, { onDelete: "cascade" }),
  round: integer("round").notNull(),
  criteriaId: uuid("criteria_id").notNull().references(() => taskAcceptanceCriteria.id, { onDelete: "cascade" }),
  reportArtifactId: uuid("report_artifact_id").notNull().references(() => taskArtifacts.id, { onDelete: "cascade" }),
  reportVersion: integer("report_version").notNull(),
  verdict: text("verdict").notNull(),
  fulfilled: integer("fulfilled").notNull(),
  pending: integer("pending").notNull(),
  blocked: integer("blocked").notNull(),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("task_execution_review_rounds_round_check", sql`${table.round} >= 1`),
  check("task_execution_review_rounds_version_check", sql`${table.reportVersion} >= 1`),
  check("task_execution_review_rounds_verdict_check", sql`${table.verdict} in ('approved','pending','blocked')`),
  check("task_execution_review_rounds_counts_check", sql`${table.fulfilled} >= 0 and ${table.pending} >= 0 and ${table.blocked} >= 0`),
  uniqueIndex("task_execution_review_rounds_review_round_unique").on(table.reviewId, table.round),
]);
