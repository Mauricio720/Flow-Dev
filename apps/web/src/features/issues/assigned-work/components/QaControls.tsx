"use client";

import { allowedActions } from "../automationStageLock";
import type { TaskDetail } from "../contract";
import { useManualActionsHidden } from "../hooks/useManualActionsHidden";
import { useQaRequest } from "../hooks/useQaRequest";
import type { QaTab } from "../hooks/useQaTab";
import { useStartedQaDialog } from "../hooks/useStartedQaDialog";
import { qaBar, type QaBarAction } from "../qaBarModel";
import type { QaGetView } from "../qaContract";
import type { AgentOption } from "../terminalContract";
import { QaActions, type QaRequestedAction } from "./QaActions";
import { QaRetryAction } from "./QaRetryAction";
import { QaSessionButton } from "./QaSessionButton";
import { QaStartAction } from "./QaStartAction";

type Props = { detail: TaskDetail; view: QaGetView; agents: AgentOption[]; stage: Pick<QaTab, "start" | "request">; refresh: () => Promise<void>; onMessage: (message: string | null) => void };

const ALWAYS_MOUNTED: readonly QaBarAction[] = ["retry", "start"];

export function QaControls({ detail, view, agents, stage, refresh, onMessage }: Props) {
  const { cycle } = view;
  const start = useStartedQaDialog(stage.start, cycle?.sessions.qa ?? null);
  const controls = useQaRequest({ cycle, request: stage.request });
  const model = qaBar({ cycle, gate: view.gate, reader: false });
  const locked = useManualActionsHidden();
  const shown = [...model.secondary, ...(model.primary ? [model.primary] : [])];
  const sequence = allowedActions([...shown, ...ALWAYS_MOUNTED.filter((action) => !shown.includes(action))], locked);
  const isPrimary = (action: QaBarAction) => model.primary === action;
  const renderAction = (action: QaBarAction) => {
    if (action === "start") return <QaStartAction key={action} view={view} agents={agents} start={start} visible={shown.includes(action)} primary={isPrimary(action)} disabledReason={model.primaryDisabledReason} />;
    if (!cycle) return null;
    if (action === "retry") return <QaRetryAction key={action} cycle={cycle} agents={agents} controls={controls} visible={shown.includes(action)} primary={isPrimary(action)} onMessage={onMessage} />;
    if (action === "view_terminal") return <QaSessionButton key={action} detail={detail} cycle={cycle} onMissing={refresh} primary={isPrimary(action)} />;
    return <QaActions key={action} action={action as QaRequestedAction} primary={isPrimary(action)} cycle={cycle} controls={controls} onMessage={onMessage} />;
  };
  return <>{sequence.map(renderAction)}</>;
}
