import { check, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users } from "../../schema";
import { tasks } from "./records";

export const taskMachines = pgTable("task_machines", {
  taskId: uuid("task_id").primaryKey().references(() => tasks.id, { onDelete: "cascade" }),
  hostId: text("host_id").notNull(),
  version: integer("version").notNull().default(1),
  assignedBy: uuid("assigned_by").references(() => users.id, { onDelete: "set null" }),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("task_machines_version_check", sql`${table.version} >= 1`),
  index("task_machines_host_id_idx").on(table.hostId),
]);
