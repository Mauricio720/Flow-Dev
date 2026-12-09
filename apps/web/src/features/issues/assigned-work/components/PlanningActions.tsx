"use client";

import { Fragment, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { TaskDetail } from "../contract";
import type { PlanningActions as Actions } from "../hooks/usePlanningActions";
import { START_ACTION_LABEL, UNKNOWN_PLANNING_NOTICE } from "../planningCopy";
import { planningBar, type PlanningBarAction } from "../planningBarModel";
import { planningLifecycle } from "../planningModel";
import { ROUTE_PURPOSES, latestSessionOf } from "../sessionStageModel";
import type { StageBarContent } from "../stageBarContract";
import { PlanningCommandNotice } from "./PlanningCommandNotice";
import { ReplanControl } from "./ReplanControl";
import { SessionTerminalButton } from "./SessionTerminalButton";
import { TerminalLaunchAction } from "./TerminalLaunchAction";

export type PlanningBarContext = { detail: TaskDetail; actions: Actions | null; started: boolean; onRefresh: () => void; onChangeRoute: () => void };
type OperatorContext = PlanningBarContext & { actions: Actions };
type ActionOptions = { reason?: string; primary?: boolean };

const BUTTON = { type: "button", size: "sm" } as const;
const NOTICE_PHASES = ["conflict", "uncertain", "resend", "rejected"];
const isSending = (actions: Actions) => actions.command.phase === "sending";

function retryFailed(detail: TaskDetail, actions: Actions) {
  const operation = detail.planning.operation;
  return operation ? actions.retry(operation.id) : undefined;
}

const OPERATOR_ACTIONS: Record<Exclude<PlanningBarAction, "view_terminal" | "refresh">, (context: OperatorContext, reason?: string) => ReactNode> = {
  analyze: ({ detail, actions }) => <Button {...BUTTON} disabled={isSending(actions) || !detail.planning.permissions.canStart} onClick={() => void actions.start()}>{START_ACTION_LABEL}</Button>,
  retry: ({ detail, actions }) => <Button {...BUTTON} disabled={isSending(actions) || !detail.planning.permissions.canRetry || !detail.planning.operation} onClick={() => void retryFailed(detail, actions)}>Tentar novamente</Button>,
  approve: ({ detail, actions }) => <Button {...BUTTON} variant="publish" disabled={isSending(actions) || actions.dirty || actions.approvalBlocked || !detail.planning.permissions.canApprove} onClick={() => void actions.approve()}>Aprovar planejamento</Button>,
  change_route: ({ detail, actions, onChangeRoute }) => <Button {...BUTTON} variant="outline" disabled={isSending(actions) || !detail.planning.permissions.canSelectRoute} onClick={onChangeRoute}>Alterar rota</Button>,
  start_session: ({ detail, actions }, reason) => <TerminalLaunchAction detail={detail} onOpened={actions.refresh} disabledReason={reason} />,
  replan: ({ actions }) => <ReplanControl busy={isSending(actions)} onReplan={() => void actions.replan()} />,
};

function renderAction(action: PlanningBarAction | null, context: PlanningBarContext, options: ActionOptions = {}): ReactNode {
  if (action === null) return null;
  const sessionId = latestSessionOf(context.detail.execution.sessions, ROUTE_PURPOSES)?.id;
  if (action === "view_terminal") return <SessionTerminalButton sessionId={sessionId} primary={options.primary} />;
  if (action === "refresh") return <Button {...BUTTON} variant="outline" onClick={context.onRefresh}>Atualizar</Button>;
  return context.actions ? OPERATOR_ACTIONS[action]({ ...context, actions: context.actions }, options.reason) : null;
}

function barMessage({ detail, actions }: PlanningBarContext): ReactNode {
  if (planningLifecycle(detail.planning) === "unknown") return <p role="alert" className="text-sm text-ink-2">{UNKNOWN_PLANNING_NOTICE}</p>;
  if (!actions || !NOTICE_PHASES.includes(actions.command.phase)) return null;
  return <PlanningCommandNotice actions={actions} />;
}

export function planningBarContent(context: PlanningBarContext): StageBarContent {
  const model = planningBar({ detail: context.detail, started: context.started, reader: context.actions === null });
  const secondary = model.secondary.map((action) => <Fragment key={action}>{renderAction(action, context)}</Fragment>);
  return { headline: model.headline, detail: model.detail, message: barMessage(context), primary: renderAction(model.primary, context, { reason: model.primaryDisabledReason, primary: true }), secondary };
}
