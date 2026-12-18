import type { TaskDetail } from "../contract";
import { isFinalSession } from "../executionModel";
import { latestSessionOf, GENERATE_PURPOSES } from "../sessionStageModel";
import { NO_TASKS_IDLE_HINT, NO_TASKS_IDLE_TITLE, NO_TASKS_RUNNING_HINT, NO_TASKS_RUNNING_TITLE } from "../taskSetCopy";

export function TasksEmptyState({ detail }: { detail: TaskDetail }) {
  const latest = latestSessionOf(detail.execution.sessions, GENERATE_PURPOSES);
  const running = latest !== null && !isFinalSession(latest);
  return (
    <div role="status" className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-line px-6 py-14 text-center">
      <p className="text-sm font-medium text-ink">{running ? NO_TASKS_RUNNING_TITLE : NO_TASKS_IDLE_TITLE}</p>
      <p className="max-w-md text-sm text-ink-2">{running ? NO_TASKS_RUNNING_HINT : NO_TASKS_IDLE_HINT}</p>
    </div>
  );
}
