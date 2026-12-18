"use client";

import type { Project } from "@/lib/projects/contract";
import type { TaskFailure, WorkSnapshot } from "../contract";
import { usePlanningActions } from "../hooks/usePlanningActions";
import { usePlanningTab } from "../hooks/usePlanningTab";
import { usePublicationTab } from "../hooks/usePublicationTab";
import { planningLifecycle } from "../planningModel";
import { withOperatorPermissions } from "../planningPermissions";
import { useDetailsTab } from "../hooks/useDetailsTab";
import { useReadOnAcceptance } from "../hooks/useReadOnAcceptance";
import { useManualTestTab } from "../hooks/useManualTestTab";
import { useQaStageTab } from "../hooks/useQaStageTab";
import { useAgentCatalog } from "../hooks/useAgentCatalog";
import { useExecutionFlow } from "../hooks/useExecutionFlow";
import { useReviewTab } from "../hooks/useReviewTab";
import { withExecutionReviewAttention } from "../executionReviewModel";
import { directReviewAvailable } from "../reviewModel";
import { useTasksTab } from "../hooks/useTasksTab";
import { withoutIdleSessions } from "../idleTaskSessions";
import { activeSessionTabIds, settledStageTabIds, withSessionAttention } from "../sessionStageModel";
import { PLANNING_TAB_ID, QA_TAB_ID, REVIEW_TAB_ID, SPEC_TAB_ID, TASKS_TAB_ID, type StageTab } from "../stageTabs";
import { workStarted } from "../workStarted";
import { sessionActivityKeyOf } from "../sessionActivityKey";
import { SessionDialogScope } from "./SessionDialogScope";
import { StageTabs } from "./StageTabs";

type InitialTab = { tabs: StageTab[]; qaOpen: boolean; reviewOpen: boolean; hasSet: boolean; activeTabIds: readonly string[] };

function initialTabId({ tabs, qaOpen, reviewOpen, hasSet, activeTabIds }: InitialTab) {
  const present = new Set(tabs.map((tab) => tab.id));
  if (qaOpen) return QA_TAB_ID;
  if (reviewOpen) return REVIEW_TAB_ID;
  const active = activeTabIds.find((id) => present.has(id));
  if (active) return active;
  if (hasSet) return TASKS_TAB_ID;
  return present.has(SPEC_TAB_ID) ? SPEC_TAB_ID : PLANNING_TAB_ID;
}

type Props = { project: Project; snapshot: WorkSnapshot; refresh: () => Promise<void>; onFailure: (failure: TaskFailure) => void };

const optional = (tab: StageTab | null) => (tab ? [tab] : []);

export function OperatorStages({ project, snapshot, refresh, onFailure }: Props) {
  const claimed = snapshot.view.viewerCanOperate && snapshot.view.claim.state === "claimed";
  const publication = usePublicationTab({ detail: snapshot.detail, enabled: planningLifecycle(snapshot.detail.planning) === "approved", reader: !claimed, refresh });
  const operate = claimed && !publication.closed;
  const detail = operate ? withOperatorPermissions(snapshot.detail) : snapshot.detail;
  const planning = usePlanningActions({ projectId: project.id, task: detail.task, input: { clear: () => undefined }, onAccepted: refresh, onChanged: refresh, onFailure, planning: detail.planning });
  const lifecycle = planningLifecycle(detail.planning);
  const planningTab = usePlanningTab({ detail, actions: operate ? planning : null, started: workStarted(snapshot), onRefresh: () => void refresh() });
  const tasks = useTasksTab({ detail, approved: lifecycle === "approved", reader: !operate, refresh });
  const flow = useExecutionFlow(detail);
  const reviewEnabled = !flow.pending && !flow.newFlow && (tasks.readable || directReviewAvailable(detail));
  const review = useReviewTab({ detail, enabled: reviewEnabled, reader: !operate, refresh });
  const qaEnabled = flow.newFlow || reviewEnabled;
  const newFlowAgents = useAgentCatalog({ projectId: detail.task.projectId, taskId: detail.task.id }, flow.newFlow && operate);
  const qa = useQaStageTab({ detail, enabled: qaEnabled, reviewApproved: flow.newFlow ? flow.finished : review.approved, reviewKey: flow.newFlow ? flow.stateKey : review.stateKey, agents: flow.newFlow ? newFlowAgents : review.agents, reader: !operate, refresh });
  const manualTest = useManualTestTab({ detail, enabled: lifecycle === "approved", reader: !operate, refresh });
  const details = useDetailsTab({ snapshot, projectId: project.id });
  useReadOnAcceptance(review.accepted || flow.finished, publication.read, sessionActivityKeyOf(detail));
  if (planningTab === null) return <StageTabs tabs={[details]} current={details.id} canAct={claimed} />;
  const { sessions } = manualTest;
  const attention = withoutIdleSessions(sessions, tasks.idleSessionIds);
  const tabs = withExecutionReviewAttention(flow.view, withSessionAttention([planningTab, ...optional(tasks.specTab), ...optional(tasks.tab), ...optional(review.tab), ...optional(qa.tab), ...optional(manualTest.tab), ...optional(publication.tab), details], attention, settledStageTabIds({ hasSpec: tasks.specTab !== null, hasSet: tasks.hasSet, tasksDone: tasks.tab?.state === "done", sessions })));
  const current = initialTabId({ tabs, qaOpen: qa.open, reviewOpen: review.open, hasSet: tasks.hasSet, activeTabIds: activeSessionTabIds(sessions) });
  return (
    <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={sessions} reader={!operate}>
      <StageTabs tabs={tabs} current={current} canAct={claimed} />
    </SessionDialogScope>
  );
}
