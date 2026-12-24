import type { taskOperations } from "../../schema";

type Operation = typeof taskOperations.$inferSelect;

export function planningStartedAt({ dispatchStartedAt, createdAt, nextRunAt }: Pick<Operation, "dispatchStartedAt" | "createdAt" | "nextRunAt">) {
  if (dispatchStartedAt) return dispatchStartedAt;
  return createdAt > nextRunAt ? createdAt : nextRunAt;
}

// A new attempt starts earlier by what the previous ones worked, because the operation keeps a single start for all of them.
export function continuedPlanningStart(operation: Operation, now: Date) {
  if (operation.attempts === 0 || !operation.heartbeatAt) return now;
  const workedMs = Math.max(0, operation.heartbeatAt.getTime() - planningStartedAt(operation).getTime());
  return new Date(now.getTime() - workedMs);
}
