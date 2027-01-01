import { and, eq, gt, inArray } from "drizzle-orm";
import type { TaskStartInput } from "../../../../application/database/dao/taskDao";
import { TaskError } from "../../../../application/services/tasks/taskErrors";
import { taskCaptureLeases } from "../../schema";
import type { Database } from "../../client";
import { payloadHash } from "./taskCommandHelpers";
import { withImageIds } from "./stagedTaskImages";

export async function assertNoCapture(database: Database, userId: string) {
  const capture = await database.select({ id: taskCaptureLeases.captureId }).from(taskCaptureLeases).where(and(eq(taskCaptureLeases.userId, userId), inArray(taskCaptureLeases.state, ["capturing", "processing"]), gt(taskCaptureLeases.expiresAt, new Date()))).limit(1);
  if (capture.length) throw new TaskError("capture_active");
}


export function startHash(input: TaskStartInput) {
  const origin = input.mapOrigin && { kind: input.mapOrigin.kind, itemId: input.mapOrigin.itemId };
  return payloadHash(withImageIds([input.projectId, input.repositoryId, input.repositoryNodeId, input.message, ...(origin ? [origin] : [])], input.imageIds));
}
