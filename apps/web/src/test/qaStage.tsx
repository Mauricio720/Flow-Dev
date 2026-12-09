import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { detailWith, sessionOf } from "@/test/execution";
import { qaOf } from "@/test/qa";
import { taskApi } from "@/test/taskApi";
import { AGENTS } from "@/test/terminal";
import { SessionDialogScope } from "@/features/issues/assigned-work/components/SessionDialogScope";
import { StageTabs } from "@/features/issues/assigned-work/components/StageTabs";
import { useQaStageTab } from "@/features/issues/assigned-work/hooks/useQaStageTab";
import type { TaskDetail } from "@/features/issues/assigned-work/contract";
import type { ExecutionSession } from "@/features/issues/assigned-work/executionContract";
import type { QaCycleView } from "@/features/issues/assigned-work/qaContract";

export function serveQa(cycle: QaCycleView | null) {
  taskApi.qa.get.query.mockResolvedValue(qaOf(cycle));
}

const refresh = async () => undefined;

function QaTabHost({ detail, reader }: { detail: TaskDetail; reader: boolean }) {
  const { tab } = useQaStageTab({ detail, enabled: true, reviewApproved: true, reviewKey: "review", agents: AGENTS, reader, refresh });
  if (!tab) return null;
  return <StageTabs tabs={[tab]} current={tab.id} canAct />;
}

export function mountQa(sessions: ExecutionSession[] = [], reader = false) {
  const detail = detailWith(sessions);
  return render(
    <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={sessions} reader={reader}>
      <QaTabHost detail={detail} reader={reader} />
    </SessionDialogScope>,
  );
}

export const qaSessionOf = (patch: Partial<ExecutionSession> = {}) => sessionOf({ runtime: "flow_dev", purpose: "qa", ...patch });
export const buttonNames = (root: HTMLElement | Document = document) => within(root as HTMLElement).queryAllByRole("button").map((button) => button.textContent);
export const qaBarRegion = () => screen.getByRole("region", { name: "Estado e ações da etapa" });
export const openQaSubTab = async (name: string) => userEvent.click(await screen.findByRole("tab", { name }));
