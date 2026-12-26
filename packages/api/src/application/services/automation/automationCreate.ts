import type { AutomationRecord, NewAutomation } from "../../database/dao/automationDao";
import { TaskError } from "../tasks/taskErrors";
import type { AutomationServiceDeps } from "./automationServiceTypes";

const ACTIVE_CONSTRAINT = "task_automations_task_active_unique";

export async function createOrRecoverAutomation({ automations }: Pick<AutomationServiceDeps, "automations">, values: NewAutomation): Promise<AutomationRecord> {
  try {
    return await automations.create(values);
  } catch (error) {
    const sameRequest = await automations.findByRequestKey(values.startedBy, values.requestKey);
    if (sameRequest) return sameRequest;
    if (constraintName(error) === ACTIVE_CONSTRAINT && await automations.findActive(values.taskId)) throw new TaskError("automation_active", undefined, error);
    throw error;
  }
}

function constraintName(error: unknown) {
  if (typeof error !== "object" || error === null) return null;
  const candidate = error as { constraint_name?: unknown; cause?: { constraint_name?: unknown } };
  const name = candidate.cause?.constraint_name ?? candidate.constraint_name;
  return typeof name === "string" ? name : null;
}
