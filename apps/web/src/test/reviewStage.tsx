import { render, within } from "@testing-library/react";
import { vi } from "vitest";
import { detailWith, sessionOf } from "@/test/execution";
import { EXECUTE_SESSION_ID, REVIEW_SESSION_ID, reviewOf } from "@/test/review";
import { taskApi } from "@/test/taskApi";
import type { TaskDetail } from "@/features/issues/assigned-work/contract";
import type { ReviewCycleView } from "@/features/issues/assigned-work/reviewContract";
import { ReviewStage } from "@/features/issues/assigned-work/components/ReviewStage";
import { SessionDialogScope } from "@/features/issues/assigned-work/components/SessionDialogScope";

export const POLL_MS = 3_000;

export function serve(cycle: ReviewCycleView | null) {
  taskApi.review.get.query.mockResolvedValue(reviewOf(cycle));
}

export function mount(sessions = [sessionOf({ id: REVIEW_SESSION_ID, runtime: "flow_dev" }), sessionOf({ id: EXECUTE_SESSION_ID, runtime: "flow_dev" })], reader = false, patch: Partial<TaskDetail> = {}) {
  const detail = detailWith(sessions, [], patch);
  return render(
    <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={sessions} reader={reader}>
      <ReviewStage detail={detail} reader={reader} refresh={vi.fn(async () => undefined)} />
    </SessionDialogScope>,
  );
}

export const buttonNames = (root: HTMLElement | Document = document) => within(root as HTMLElement).queryAllByRole("button").map((button) => button.textContent);
