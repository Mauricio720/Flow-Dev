import { and, eq } from "drizzle-orm";
import type { ConcludeMapReconciliation } from "../../../../application/database/dao/mapReconciliationDao";
import type { Tx } from "../application-map/mapChangeWriter";
import { projectMaps, taskMapReconciliations, tasks } from "../../schema";
import { MapConclusionError } from "./mapConclusionErrors";

export async function lockConclusionTask(tx: Tx, input: ConcludeMapReconciliation) {
  const [task] = await tx.select({ id: tasks.id }).from(tasks).where(and(eq(tasks.id, input.taskId), eq(tasks.projectId, input.projectId))).for("update").limit(1);
  if (!task) throw new MapConclusionError("map_reconciliation_incomplete", "O trabalho não está disponível.");
}

export async function lockConclusionMap(tx: Tx, projectId: string) {
  const [map] = await tx.select().from(projectMaps).where(eq(projectMaps.projectId, projectId)).for("update").limit(1);
  if (!map) throw new MapConclusionError("map_reconciliation_incomplete", "O mapa não está disponível.");
  return map;
}

export async function lockConclusionRecord(tx: Tx, input: ConcludeMapReconciliation) {
  const [reconciliation] = await tx.select().from(taskMapReconciliations).where(and(eq(taskMapReconciliations.id, input.reconciliationId), eq(taskMapReconciliations.taskId, input.taskId), eq(taskMapReconciliations.projectId, input.projectId))).for("update").limit(1);
  if (!reconciliation) throw new MapConclusionError("map_reconciliation_incomplete", "A reconciliação não está disponível.");
  return reconciliation;
}
