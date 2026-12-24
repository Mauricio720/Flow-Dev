"use client";

import type { TaskDetail } from "../contract";
import { useRegressionRequest } from "../hooks/useRegressionRequest";
import type { RegressionTab } from "../hooks/useRegressionTab";
import { useStartedRegressionDialog } from "../hooks/useStartedRegressionDialog";
import { regressionBar, type RegressionBarAction } from "../regressionBarModel";
import type { RegressionGetView } from "../regressionContract";
import type { AgentOption } from "../terminalContract";
import { RegressionActions, type RegressionRequestedAction } from "./RegressionActions";
import { RegressionRetryAction } from "./RegressionRetryAction";
import { RegressionSessionButton } from "./RegressionSessionButton";
import { RegressionStartAction } from "./RegressionStartAction";

type Props = { detail: TaskDetail; view: RegressionGetView; agents: AgentOption[]; stage: Pick<RegressionTab, "start" | "request">; refresh: () => Promise<void>; onMessage: (message: string | null) => void };

const isStartAction = (action: RegressionBarAction): action is "start" | "rerun" => action === "start" || action === "rerun";

export function RegressionControls({ detail, view, agents, stage, refresh, onMessage }: Props) {
  const { cycle } = view;
  const start = useStartedRegressionDialog(stage.start, cycle?.sessions.regression ?? null);
  const controls = useRegressionRequest({ cycle, request: stage.request });
  const model = regressionBar({ view, reader: false });
  const startAction = model.actions.find(isStartAction);
  const primary = model.awaiting ? null : model.actions[0];
  const terminal = cycle && model.terminal ? <RegressionSessionButton key="terminal" detail={detail} cycle={cycle} onMissing={refresh} primary={model.awaiting} /> : null;
  const renderAction = (action: RegressionBarAction) => {
    if (isStartAction(action) || action === "retry") return null;
    return <RegressionActions key={action} action={action as RegressionRequestedAction} primary={action === primary} controls={controls} onMessage={onMessage} />;
  };
  return (
    <>
      {model.awaiting ? null : terminal}
      {[...model.actions].reverse().map(renderAction)}
      <RegressionRetryAction current={view.defaults} agents={agents} controls={controls} visible={model.actions.includes("retry")} primary={primary === "retry"} onMessage={onMessage} />
      <RegressionStartAction view={view} agents={agents} start={start} action={startAction ?? "start"} visible={startAction !== undefined} primary={startAction !== undefined && startAction === primary} disabledReason={model.disabledReason} />
      {model.awaiting ? terminal : null}
    </>
  );
}
