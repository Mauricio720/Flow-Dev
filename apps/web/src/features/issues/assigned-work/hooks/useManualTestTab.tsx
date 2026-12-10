"use client";

import { useMemo } from "react";
import { ManualTestBarMessage } from "../components/ManualTestBarMessage";
import { ManualTestOpenButton } from "../components/ManualTestOpenButton";
import { ManualTestSessionButton } from "../components/ManualTestSessionButton";
import { manualTestSubTabs } from "../components/ManualTestStage";
import type { TaskDetail } from "../contract";
import type { ExecutionSession } from "../executionContract";
import { MANUAL_TEST_TAB_ID, MANUAL_TEST_TAB_LABEL, type StageTab } from "../stageTabs";
import { manualTestBar, manualTestSessions } from "../manualTestModel";
import { useManualTestOpen } from "./useManualTestOpen";
import { useManualTestView } from "./useManualTestView";

type Input = { detail: TaskDetail; enabled: boolean; reader: boolean; refresh: () => Promise<void> };
type ManualTestTab = { tab: StageTab | null; sessions: ExecutionSession[] };

const activityKeyOf = (detail: TaskDetail) => detail.execution.sessions.map((session) => `${session.id}:${session.status}`).join(",");

export function useManualTestTab({ detail, enabled, reader, refresh }: Input): ManualTestTab {
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  const view = useManualTestView(scope, enabled, activityKeyOf(detail));
  const openState = useManualTestOpen(scope);
  const sessions = useMemo(() => manualTestSessions(detail.execution.sessions, view), [detail.execution.sessions, view]);
  if (!enabled || !view) return { tab: null, sessions };
  const { state, headline } = manualTestBar(view);
  const canOpen = Boolean(view.ready) && !reader;
  const secondary = <ManualTestSessionButton detail={detail} sessionId={view.latest.sessionId} onMissing={refresh} />;
  const primary = canOpen ? <ManualTestOpenButton openState={openState} folderAvailable={view.folderAvailable} /> : undefined;
  const message = canOpen ? <ManualTestBarMessage folderAvailable={view.folderAvailable} error={openState.error} /> : undefined;
  const tab: StageTab = { id: MANUAL_TEST_TAB_ID, label: MANUAL_TEST_TAB_LABEL, state, bar: { headline, primary, secondary, message }, panel: null, subTabs: manualTestSubTabs({ view, openState }) };
  return { tab, sessions };
}
