"use client";

import type { Project } from "@/lib/projects/contract";
import type { TaskFailure, WorkSnapshot } from "../contract";
import { usePlanningActions } from "../hooks/usePlanningActions";
import { usePublicationTab } from "../hooks/usePublicationTab";
import { planningLifecycle } from "../planningModel";
import { withOperatorPermissions } from "../planningPermissions";
import { useReadOnAcceptance } from "../hooks/useReadOnAcceptance";
import { useQaStageTab } from "../hooks/useQaStageTab";
import { useReviewTab } from "../hooks/useReviewTab";
import { directReviewAvailable } from "../reviewModel";
import { useTasksTab } from "../hooks/useTasksTab";
import { activeSessionTabIds, settledStageTabIds, withSessionAttention } from "../sessionStageModel";
import { PLANNING_TAB_ID, PLANNING_TAB_LABEL, QA_TAB_ID, REVIEW_TAB_ID, SPEC_TAB_ID, TASKS_TAB_ID, planningTabState, type StageTab } from "../stageTabs";
import { PlanningStage } from "./PlanningStage";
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
  const tasks = useTasksTab({ detail, approved: lifecycle === "approved", reader: !operate, refresh });
  const reviewEnabled = tasks.readable || directReviewAvailable(detail);
  const review = useReviewTab({ detail, enabled: reviewEnabled, reader: !operate, refresh });
  const qa = useQaStageTab({ detail, enabled: reviewEnabled, reviewApproved: review.approved, reviewKey: review.stateKey, agents: review.agents, reader: !operate, refresh });
  useReadOnAcceptance(review.accepted, publication.read);
  if (lifecycle === null) return null;
  const sessions = detail.execution.sessions;
  const lead: StageTab = { id: PLANNING_TAB_ID, label: PLANNING_TAB_LABEL, state: planningTabState(detail.planning, lifecycle), panel: <PlanningStage detail={detail} actions={operate ? planning : null} onRefresh={() => void refresh()} /> };
  const tabs = withSessionAttention([lead, ...optional(tasks.specTab), ...optional(tasks.tab), ...optional(review.tab), ...optional(qa.tab), ...optional(publication.tab)], sessions, settledStageTabIds({ hasSpec: tasks.specTab !== null, hasSet: tasks.hasSet, tasksDone: tasks.tab?.state === "done", sessions }));
  const current = initialTabId({ tabs, qaOpen: qa.open, reviewOpen: review.open, hasSet: tasks.hasSet, activeTabIds: activeSessionTabIds(sessions) });
  return (
    <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={sessions} reader={!operate}>
      <StageTabs tabs={tabs} current={current} canAct={claimed} />
    </SessionDialogScope>
  );
}
