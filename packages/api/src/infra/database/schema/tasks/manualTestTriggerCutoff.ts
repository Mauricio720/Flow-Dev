import { integer, pgTable, timestamp } from "drizzle-orm/pg-core";

export const taskManualTestTriggerCutoff = pgTable("task_manual_test_trigger_cutoff", {
  id: integer("id").primaryKey(),
  cutoffAt: timestamp("cutoff_at", { withTimezone: true }).notNull(),
});
