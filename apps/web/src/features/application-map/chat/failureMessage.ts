import { taskFailure } from "@/lib/tasks/taskFailure";
import { ACTION_FAILED } from "./chatCopy";

export function failureMessage(error: unknown) {
  const { code } = taskFailure(error);
  return code && code !== "INTERNAL_SERVER_ERROR" && error instanceof Error ? error.message : ACTION_FAILED;
}
