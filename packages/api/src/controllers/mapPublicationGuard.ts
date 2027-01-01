import { TaskError } from "../application/services/tasks/taskErrors";
import type { MapTargetGuard } from "../application/services/map-links/mapTargetGuard";

export async function assertMapPublication(guard: MapTargetGuard, taskId: string, input: Parameters<MapTargetGuard["assertPublishable"]>[0]) {
  try { await guard.assertPublishable(input); } catch (error) {
    if (error instanceof TaskError && (error.reason === "map_target_required" || error.reason === "map_target_removed")) console.warn("[map-publication] rejected", { taskId, reason: error.reason });
    throw error;
  }
}
