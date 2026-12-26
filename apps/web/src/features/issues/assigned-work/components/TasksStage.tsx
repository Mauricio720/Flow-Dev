"use client";

import type { TaskDetail } from "../contract";
import { useArtifactViewer } from "../hooks/useArtifactViewer";
import { useTaskSet, type TaskSetState } from "../hooks/useTaskSet";
import { TASKS_STAGE_LABEL, TASK_SET_LOADING } from "../taskSetCopy";
import type { TerminalScope } from "../terminalContract";
import { TaskSetBody } from "./TaskSetBody";
import { TasksEmptyState } from "./TasksEmptyState";

type Props = { scope: TerminalScope; detail: TaskDetail; source?: TaskSetState };

const Failure = ({ message }: { message: string }) => <p role="alert" className="text-sm text-destructive">{message}</p>;

export function TasksStage({ scope, detail, source }: Props) {
  const own = useTaskSet(scope, { enabled: !source, poll: true });
  const { data, failure } = source ?? own;
  const viewer = useArtifactViewer(scope);
  if (!data) return failure ? <Failure message={failure} /> : <p role="status" className="text-sm text-ink-2">{TASK_SET_LOADING}</p>;
  return (
    <section aria-label={TASKS_STAGE_LABEL} className="space-y-10">
      {failure ? <Failure message={failure} /> : null}
      {data.set === null ? <TasksEmptyState detail={detail} /> : <TaskSetBody scope={scope} set={data.set} detail={detail} viewer={viewer} />}
    </section>
  );
}
