import { act, render } from "@testing-library/react";
import { vi } from "vitest";
import { SessionDialogScope } from "@/features/issues/assigned-work/components/SessionDialogScope";
import { StageTabs } from "@/features/issues/assigned-work/components/StageTabs";
import type { TaskDetail } from "@/features/issues/assigned-work/contract";
import { useTasksTab } from "@/features/issues/assigned-work/hooks/useTasksTab";
import { trpc } from "@/lib/trpc/client";
import type { PlanView } from "@/features/issues/assigned-work/planContract";
import type { TaskSetView } from "@/features/issues/assigned-work/taskSetContract";
import { P, T, approvedDetail } from "./tasks";

const SCOPE = { projectId: P, taskId: T };

type Props = { detail: TaskDetail; reader: boolean };

function TasksTabHost({ detail, reader }: Props) {
  const { tab, specTab } = useTasksTab({ detail, approved: true, reader, refresh: async () => undefined });
  const tabs = [specTab, tab].flatMap((candidate) => (candidate ? [candidate] : []));
  const first = tabs[0];
  if (!first) return null;
  return (
    <SessionDialogScope scope={SCOPE} sessions={detail.execution.sessions} reader={reader}>
      <StageTabs tabs={tabs} current={tab?.id ?? first.id} canAct />
    </SessionDialogScope>
  );
}

type MountInput = { view: TaskSetView; plan?: PlanView; detail?: TaskDetail; reader?: boolean };

export async function mountTasksTab({ view, plan, detail = approvedDetail(), reader = false }: MountInput) {
  vi.mocked(trpc.tasks.taskSet.get.query).mockResolvedValue(view);
  if (plan) vi.mocked(trpc.tasks.plan.get.query).mockResolvedValue(plan);
  const result = render(<TasksTabHost detail={detail} reader={reader} />);
  await act(async () => undefined);
  return result;
}
