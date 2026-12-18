"use client";

import type { TaskDetail } from "../contract";
import { isDirectRoute, isExecutionReviewFinal } from "../executionReviewModel";
import type { ExecutionReviewData } from "../executionReviewContract";
import { useExecutionReview } from "./useExecutionReview";

export type ExecutionFlow = { view: ExecutionReviewData | null; newFlow: boolean; pending: boolean; finished: boolean; stateKey: string };

export function useExecutionFlow(detail: TaskDetail): ExecutionFlow {
  const direct = isDirectRoute(detail);
  const sessionsKey = detail.execution.sessions.map((session) => session.id).join(",");
  const review = useExecutionReview({ projectId: detail.task.projectId, taskId: detail.task.id }, direct, sessionsKey);
  const view = review.view;
  return { view, newFlow: view !== null, pending: direct && !review.loaded, finished: view !== null && isExecutionReviewFinal(view.state), stateKey: view ? `${view.sessionId}:${view.state}` : "none" };
}
