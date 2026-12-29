import { TasksWorkspace } from "@/features/issues/assigned-work/components/TasksWorkspace";
import { StageBar } from "@/features/issues/assigned-work/components/StageBar";
import { tasksBarContent } from "@/features/issues/assigned-work/components/TasksBarActions";
import type { TaskDetail } from "@/features/issues/assigned-work/contract";
import { useExecutionPlan } from "@/features/issues/assigned-work/hooks/useExecutionPlan";
import { usePlanRun } from "@/features/issues/assigned-work/hooks/usePlanRun";
import type { TaskSetData } from "@/features/issues/assigned-work/taskSetContract";
import { P, T } from "./tasks";
import { viewOf } from "./taskSet";

const SCOPE = { projectId: P, taskId: T };

type Props = { detail: TaskDetail; set: TaskSetData; reader: boolean };

export function PlanEditorHost({ detail, set, reader }: Props) {
  const plan = useExecutionPlan(SCOPE, { enabled: true });
  const run = usePlanRun({ scope: SCOPE, view: plan.view, onChanged: plan.refresh });
  const bar = tasksBarContent({ detail, view: viewOf(set), plan, run, reader, onOpened: async () => undefined });
  return (
    <>
      <StageBar stage={{ id: "tasks", label: "Tarefas", bar }} />
      <TasksWorkspace detail={detail} set={set} plan={{ state: plan, reader }} onOpen={() => undefined} />
    </>
  );
}
