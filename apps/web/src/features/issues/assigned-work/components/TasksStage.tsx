"use client";

import type { TaskDetail } from "../contract";
import { useArtifactViewer } from "../hooks/useArtifactViewer";
import { useTaskSet, type TaskSetState } from "../hooks/useTaskSet";
import { TASKS_STAGE_LABEL, TASK_SET_LOADING } from "../taskSetCopy";
import type { TerminalScope } from "../terminalContract";
import { TaskSetBody } from "./TaskSetBody";
import type { PlanSource } from "./TasksWorkspace";
import { TasksEmptyState } from "./TasksEmptyState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Props = { scope: TerminalScope; detail: TaskDetail; source?: TaskSetState; plan?: PlanSource };

const Failure = ({ message }: { message: string }) => <p role="alert" className="text-sm text-destructive">{message}</p>;

export function TasksStage({ scope, detail, source, plan }: Props) {
  const own = useTaskSet(scope, { enabled: !source, poll: true });
  const { data, failure } = source ?? own;
  const viewer = useArtifactViewer(scope);
  if (!data) return failure ? <Failure message={failure} /> : <LoadingSkeleton label={TASK_SET_LOADING} shape="rows" />;
  return (
    <section aria-label={TASKS_STAGE_LABEL} className="space-y-4">
      {failure ? <Failure message={failure} /> : null}
      {data.set === null ? <TasksEmptyState detail={detail} /> : <TaskSetBody scope={scope} set={data.set} detail={detail} viewer={viewer} plan={plan} />}
    </section>
  );
}
