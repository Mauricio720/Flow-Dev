import type { TaskDetail } from "../contract";
import { isFinalSession } from "../executionModel";
import { latestSessionOf, GENERATE_PURPOSES } from "../sessionStageModel";
import { NO_TASKS_IDLE_HINT, NO_TASKS_IDLE_TITLE, NO_TASKS_RUNNING_HINT, NO_TASKS_RUNNING_TITLE } from "../taskSetCopy";
import { StageEmptyState } from "./StageEmptyState";

export function TasksEmptyState({ detail }: { detail: TaskDetail }) {
  const latest = latestSessionOf(detail.execution.sessions, GENERATE_PURPOSES);
  const running = latest !== null && !isFinalSession(latest);
  return <StageEmptyState title={running ? NO_TASKS_RUNNING_TITLE : NO_TASKS_IDLE_TITLE} hint={running ? NO_TASKS_RUNNING_HINT : NO_TASKS_IDLE_HINT} />;
}
