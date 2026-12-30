import { render, screen, within } from "@testing-library/react";
import { detailWith, sessionOf } from "@/test/execution";
import { regressionOf } from "@/test/regression";
import { taskApi } from "@/test/taskApi";
import { AGENTS } from "@/test/terminal";
import { SessionDialogScope } from "@/features/issues/assigned-work/components/SessionDialogScope";
import { StageTabs } from "@/features/issues/assigned-work/components/StageTabs";
import { useRegressionStageTab } from "@/features/issues/assigned-work/hooks/useRegressionStageTab";
import type { TaskDetail } from "@/features/issues/assigned-work/contract";
import type { ExecutionSession } from "@/features/issues/assigned-work/executionContract";
import type { RegressionCycleView, RegressionGetView } from "@/features/issues/assigned-work/regressionContract";

export function serveRegression(cycle: RegressionCycleView | null, patch: Partial<RegressionGetView> = {}) {
  taskApi.regression.get.query.mockResolvedValue(regressionOf(cycle, patch));
}

const refresh = async () => undefined;

function RegressionTabHost({ detail, reader }: { detail: TaskDetail; reader: boolean }) {
  const { tab } = useRegressionStageTab({ detail, enabled: true, reviewFinished: true, refreshKey: "review", agents: AGENTS, reader, refresh });
  if (!tab) return null;
  return <StageTabs tabs={[tab]} current={tab.id} canAct />;
}

export function mountRegression(sessions: ExecutionSession[] = [], reader = false) {
  const detail = detailWith(sessions);
  return render(
    <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={sessions} reader={reader}>
      <RegressionTabHost detail={detail} reader={reader} />
    </SessionDialogScope>,
  );
}

export const regressionSessionOf = (patch: Partial<ExecutionSession> = {}) => sessionOf({ runtime: "flow_dev", purpose: "regression", ...patch });
export const regressionBarRegion = () => screen.getByRole("region", { name: "Estado e ações da etapa" });
export const regressionButton = (name: string | RegExp) => within(regressionBarRegion()).findByRole("button", { name });
