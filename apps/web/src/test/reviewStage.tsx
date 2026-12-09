import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { detailWith, sessionOf } from "@/test/execution";
import { EXECUTE_SESSION_ID, REVIEW_SESSION_ID, reviewOf } from "@/test/review";
import { taskApi } from "@/test/taskApi";
import type { TaskDetail } from "@/features/issues/assigned-work/contract";
import type { ReviewCycleView } from "@/features/issues/assigned-work/reviewContract";
import { SessionDialogScope } from "@/features/issues/assigned-work/components/SessionDialogScope";
import { StageTabs } from "@/features/issues/assigned-work/components/StageTabs";
import { useReviewTab } from "@/features/issues/assigned-work/hooks/useReviewTab";

export const POLL_MS = 3_000;

export function serve(cycle: ReviewCycleView | null) {
  taskApi.review.get.query.mockResolvedValue(reviewOf(cycle));
}

const refresh = async () => undefined;

function ReviewTabHost({ detail, reader }: { detail: TaskDetail; reader: boolean }) {
  const { tab } = useReviewTab({ detail, enabled: true, reader, refresh });
  if (!tab) return null;
  return <StageTabs tabs={[tab]} current={tab.id} canAct />;
}

export function mount(sessions = [sessionOf({ id: REVIEW_SESSION_ID, runtime: "flow_dev" }), sessionOf({ id: EXECUTE_SESSION_ID, runtime: "flow_dev" })], reader = false, patch: Partial<TaskDetail> = {}) {
  const detail = detailWith(sessions, [], patch);
  return render(
    <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={sessions} reader={reader}>
      <ReviewTabHost detail={detail} reader={reader} />
    </SessionDialogScope>,
  );
}

export const buttonNames = (root: HTMLElement | Document = document) => within(root as HTMLElement).queryAllByRole("button").map((button) => button.textContent);

export const stageBarRegion = () => screen.getByRole("region", { name: "Estado e ações da etapa" });

export const openSubTab = async (name: string) => userEvent.click(await screen.findByRole("tab", { name }));
