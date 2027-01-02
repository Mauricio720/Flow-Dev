"use client";

import type { Project } from "@/lib/projects/contract";
import type { TaskFailure, WorkSnapshot } from "../contract";
import { usePlanningActions } from "../hooks/usePlanningActions";
import { usePlanningTab } from "../hooks/usePlanningTab";
import { usePublicationTab } from "../hooks/usePublicationTab";
import { planningLifecycle } from "../planningModel";
import { withOperatorPermissions } from "../planningPermissions";
import { useAccountLimitsBanner } from "../hooks/useAccountLimitsBanner";
import { useStageFocus } from "../hooks/useStageFocus";
import { useDetailsTab } from "../hooks/useDetailsTab";
import { useCycleStageTabs } from "../hooks/useCycleStageTabs";
import { useManualTestTab } from "../hooks/useManualTestTab";
import { withExecutionReviewAttention } from "../executionReviewModel";
import { useTasksTab } from "../hooks/useTasksTab";
import { workElsewhere } from "../machineModel";
import { OtherMachineContext } from "../otherMachineContext";
import { RegressionRerunContext } from "../regressionRerunContext";
import { withoutIdleSessions } from "../idleTaskSessions";
import { sessionDocuments } from "../sessionDocumentsModel";
import { activeSessionTabIds, settledStageTabIds, withSessionAttention } from "../sessionStageModel";
import { PLANNING_TAB_ID, PUBLICATION_TAB_ID, QA_TAB_ID, REGRESSION_TAB_ID, REVIEW_TAB_ID, SPEC_TAB_ID, TASKS_TAB_ID, type StageTab } from "../stageTabs";
import { workStarted } from "../workStarted";
import { AutomationArea } from "./AutomationArea";
import { AutomationStartAction } from "./AutomationStartAction";
import { AutomationScope } from "./AutomationScope";
import { SessionDialogScope } from "./SessionDialogScope";
import { StageTabs } from "./StageTabs";

type InitialTab = { tabs: StageTab[]; regressionOpen: boolean; qaOpen: boolean; reviewOpen: boolean; hasSet: boolean; activeTabIds: readonly string[]; publicationLeads: boolean };

function initialTabId({ tabs, regressionOpen, qaOpen, reviewOpen, hasSet, activeTabIds, publicationLeads }: InitialTab) {
  const present = new Set(tabs.map((tab) => tab.id));
  if (regressionOpen) return REGRESSION_TAB_ID;
  if (qaOpen) return QA_TAB_ID;
  if (reviewOpen) return REVIEW_TAB_ID;
  const active = activeTabIds.find((id) => present.has(id));
  if (active) return active;
  if (publicationLeads && present.has(PUBLICATION_TAB_ID)) return PUBLICATION_TAB_ID;
  if (hasSet) return TASKS_TAB_ID;
  return present.has(SPEC_TAB_ID) ? SPEC_TAB_ID : PLANNING_TAB_ID;
}

type Props = { project: Project; snapshot: WorkSnapshot; refresh: () => Promise<void>; onFailure: (failure: TaskFailure) => void };

const optional = (tab: StageTab | null) => (tab ? [tab] : []);

export function OperatorStages({ project, snapshot, refresh, onFailure }: Props) {
  const claimed = snapshot.view.viewerCanOperate && snapshot.view.claim.state === "claimed";
  const elsewhere = workElsewhere(snapshot.view.machine);
  const publication = usePublicationTab({ detail: snapshot.detail, enabled: planningLifecycle(snapshot.detail.planning) === "approved", reader: !claimed || elsewhere, refresh });
  const operate = claimed && !elsewhere && !publication.closed;
  const detail = operate ? withOperatorPermissions(snapshot.detail) : snapshot.detail;
  const planning = usePlanningActions({ projectId: project.id, task: detail.task, input: { clear: () => undefined }, onAccepted: refresh, onChanged: refresh, onFailure, planning: detail.planning });
  const lifecycle = planningLifecycle(detail.planning);
  const planningTab = usePlanningTab({ detail, actions: operate ? planning : null, started: workStarted(snapshot), onRefresh: () => void refresh() });
  const tasks = useTasksTab({ detail, approved: lifecycle === "approved", reader: !operate, refresh });
  const { flow, review, qa, regression } = useCycleStageTabs({ detail, tasksReadable: tasks.readable, reader: !operate, refresh, readPublication: publication.read });
  const manualTest = useManualTestTab({ detail, enabled: lifecycle === "approved", reader: !operate, refresh });
  const details = useDetailsTab({ snapshot, projectId: project.id });
  const { focus, focusTab } = useStageFocus();
  const limits = useAccountLimitsBanner(focusTab);
  if (planningTab === null) return <StageTabs tabs={[details]} current={details.id} canAct={claimed} banner={limits} focus={focus} />;
  const { sessions } = manualTest;
  const attention = withoutIdleSessions(sessions, tasks.idleSessionIds);
  const tabs = withExecutionReviewAttention(flow.view, withSessionAttention([planningTab, ...optional(tasks.specTab), ...optional(tasks.tab), ...optional(review.tab), ...optional(qa.tab), ...optional(manualTest.tab), ...optional(regression.tab), ...optional(publication.tab), details], attention, settledStageTabIds({ hasSpec: tasks.specTab !== null, hasSet: tasks.hasSet, tasksDone: tasks.tab?.state === "done", regressionDecided: regression.settled, sessions })));
  const current = initialTabId({ tabs, regressionOpen: regression.open, qaOpen: qa.open, reviewOpen: review.open, hasSet: tasks.hasSet, activeTabIds: activeSessionTabIds(sessions), publicationLeads: publication.leadsFlow });
  const documents = sessionDocuments({ taskId: detail.task.id, artifacts: detail.execution.artifacts, view: tasks.view, reviewRounds: review.rounds, qaRounds: qa.rounds, executionRounds: flow.view?.rounds ?? [] });
  const refreshStages = async () => { await refresh(); await publication.read(); };
  return (
    <OtherMachineContext.Provider value={claimed && elsewhere ? snapshot.view.machine.name : null}>
      <AutomationScope detail={detail} enabled={lifecycle === "approved"} operate={operate} plan={tasks.planSessions} reviewer={flow.view?.reviewer ?? null} refresh={refreshStages} focusTab={focusTab}>
        <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={sessions} reader={!operate} documents={documents}>
          <RegressionRerunContext.Provider value={regression.rerun}>
            <StageTabs tabs={tabs} current={current} canAct={claimed} banner={<div className="flex flex-wrap items-start gap-2 empty:hidden">{limits ? <div className="min-w-0 flex-1 basis-96">{limits}</div> : null}<AutomationArea /></div>} barAction={<AutomationStartAction />} focus={focus} />
          </RegressionRerunContext.Provider>
        </SessionDialogScope>
      </AutomationScope>
    </OtherMachineContext.Provider>
  );
}
