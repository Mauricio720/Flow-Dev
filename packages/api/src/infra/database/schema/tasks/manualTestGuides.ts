import { index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projects, users } from "../../schema";
import { tasks } from "./records";
import { taskTerminalSessions } from "./terminal";

export const taskManualTestGuides = pgTable("task_manual_test_guides", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "restrict" }),
  hostId: text("host_id").notNull(),
  trigger: text("trigger").notNull(),
  sourceSessionId: uuid("source_session_id").references(() => taskTerminalSessions.id, { onDelete: "set null" }),
  sourceCycleId: uuid("source_cycle_id"),
  actorId: uuid("actor_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  agent: text("agent").notNull(),
  model: text("model").notNull(),
  effort: text("effort").notNull(),
  state: text("state").notNull(),
  sessionId: uuid("session_id").references(() => taskTerminalSessions.id, { onDelete: "set null" }),
  content: text("content"),
  prepareSteps: jsonb("prepare_steps").$type<{ url: string | null; steps: string[] }>(),
  reason: text("reason"),
  revision: integer("revision").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("task_manual_test_guides_task_queued_unique").on(table.taskId).where(sql`${table.state} = 'queued'`),
  uniqueIndex("task_manual_test_guides_task_generating_unique").on(table.taskId).where(sql`${table.state} = 'generating'`),
  index("task_manual_test_guides_task_created_idx").on(table.taskId, table.createdAt.desc()),
  index("task_manual_test_guides_host_state_idx").on(table.hostId, table.state),
]);
