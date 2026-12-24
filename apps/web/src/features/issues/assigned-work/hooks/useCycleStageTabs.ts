"use client";

import type { TaskDetail } from "../contract";
import { directReviewAvailable } from "../reviewModel";
import { sessionActivityKeyOf } from "../sessionActivityKey";
import { useAgentCatalog } from "./useAgentCatalog";
import { useExecutionFlow } from "./useExecutionFlow";
import { useQaStageTab } from "./useQaStageTab";
import { useReadOnAcceptance } from "./useReadOnAcceptance";
import { useRegressionStageTab } from "./useRegressionStageTab";
import { useReviewTab } from "./useReviewTab";

type Input = { detail: TaskDetail; tasksReadable: boolean; reader: boolean; refresh: () => Promise<void>; readPublication: () => Promise<void> };

export function useCycleStageTabs({ detail, tasksReadable, reader, refresh, readPublication }: Input) {
  const flow = useExecutionFlow(detail);
  const reviewEnabled = !flow.pending && !flow.newFlow && (tasksReadable || directReviewAvailable(detail));
  const review = useReviewTab({ detail, enabled: reviewEnabled, reader, refresh });
  const newFlowAgents = useAgentCatalog({ projectId: detail.task.projectId, taskId: detail.task.id }, flow.newFlow && !reader);
  const agents = flow.newFlow ? newFlowAgents : review.agents;
  const reviewFinished = flow.newFlow ? flow.finished : review.approved;
  const reviewKey = flow.newFlow ? flow.stateKey : review.stateKey;
  const activityKey = sessionActivityKeyOf(detail);
  const enabled = flow.newFlow || reviewEnabled;
  const regression = useRegressionStageTab({ detail, enabled, reviewFinished, refreshKey: `${reviewKey}|${activityKey}`, agents, reader, refresh });
  const qa = useQaStageTab({ detail, enabled, reviewApproved: reviewFinished, reviewKey: `${reviewKey}|${regression.stateKey}`, agents, reader, refresh });
  useReadOnAcceptance(review.accepted || flow.finished, readPublication, activityKey);
  useReadOnAcceptance(regression.tab !== null, readPublication, regression.stateKey);
  return { flow, review, qa, regression };
}
