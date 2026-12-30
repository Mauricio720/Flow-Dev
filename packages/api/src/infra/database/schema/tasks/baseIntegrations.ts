import { check, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tasks } from "./records";
import { taskReviewCycles } from "./reviewCycles";
import { taskPublications } from "./publications";

export const taskBaseIntegrations = pgTable("task_base_integrations", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  cycleId: uuid("cycle_id").references(() => taskReviewCycles.id, { onDelete: "set null" }),
  round: integer("round"),
  publicationId: uuid("publication_id").references(() => taskPublications.id, { onDelete: "set null" }),
  moment: text("moment").notNull(),
  baseBranch: text("base_branch").notNull(),
  baseSha: text("base_sha"),
  result: text("result").notNull(),
  files: jsonb("files").notNull().default([]),
  extraFiles: jsonb("extra_files").notNull().default([]),
  pullRequests: jsonb("pull_requests"),
  backupRef: text("backup_ref"),
  mergedTree: text("merged_tree"),
  failure: text("failure"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (table) => [
  check("task_base_integrations_moment_check", sql`${table.moment} in ('start','regression','publication','opened')`),
  check("task_base_integrations_result_check", sql`${table.result} in ('current','integrated','resolving','resolved','failed','conflict','kept_local','unavailable')`),
  check("task_base_integrations_round_check", sql`${table.round} is null or ${table.round} >= 1`),
  check("task_base_integrations_files_array_check", sql`jsonb_typeof(${table.files}) = 'array'`),
  check("task_base_integrations_extra_files_array_check", sql`jsonb_typeof(${table.extraFiles}) = 'array'`),
  check("task_base_integrations_pull_requests_array_check", sql`${table.pullRequests} is null or jsonb_typeof(${table.pullRequests}) = 'array'`),
  uniqueIndex("task_base_integrations_task_resolving_unique").on(table.taskId).where(sql`${table.result} = 'resolving'`),
  index("task_base_integrations_task_moment_created_idx").on(table.taskId, table.moment, table.createdAt),
  index("task_base_integrations_cycle_created_idx").on(table.cycleId, table.createdAt),
]);
