import { sql } from "drizzle-orm";
import type { CleanupStep } from "./deletionPurge";

export const MAP_CYCLE_CLEANUP_STEPS: CleanupStep[] = [
  { table: "task_map_context_deliveries", description: "Map context deliveries", run: (db, taskId) => db.execute(sql`DELETE FROM task_map_context_deliveries WHERE context_id IN (SELECT id FROM task_map_contexts WHERE task_id = ${taskId})`) },
  { table: "task_map_contexts", description: "Map context versions", run: (db, taskId) => db.execute(sql`DELETE FROM task_map_contexts WHERE task_id = ${taskId}`) },
  { table: "task_map_proposals", description: "Map proposals", run: (db, taskId) => db.execute(sql`DELETE FROM task_map_proposals WHERE reconciliation_id IN (SELECT id FROM task_map_reconciliations WHERE task_id = ${taskId})`) },
  { table: "task_map_proposal_runs", description: "Map proposal attempts", run: (db, taskId) => db.execute(sql`DELETE FROM task_map_proposal_runs WHERE reconciliation_id IN (SELECT id FROM task_map_reconciliations WHERE task_id = ${taskId})`) },
  { table: "task_map_reconciliations", description: "Map reconciliations", run: (db, taskId) => db.execute(sql`DELETE FROM task_map_reconciliations WHERE task_id = ${taskId}`) },
];
