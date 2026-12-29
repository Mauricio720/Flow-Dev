"use client";

import { Fragment, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { TaskDetail } from "../contract";
import type { ExecutionPlanState } from "../hooks/useExecutionPlan";
import type { PlanRunControls } from "../hooks/usePlanRun";
import { RELOAD_LABEL, SAVE_LABEL, SAVING_LABEL } from "../planCopy";
import { PAUSE_RUN_LABEL, RESUME_RUN_LABEL, RUN_PLAN_LABEL } from "../planRunCopy";
import { runSessionId } from "../planRunModel";
import { GENERATE_PURPOSES, ROUTE_PURPOSES, latestSessionOf } from "../sessionStageModel";
import type { StageBarContent } from "../stageBarContract";
import type { TaskSetView } from "../taskSetContract";
import { specBar, tasksBar, type TasksBarAction, type TasksBarModel } from "../tasksBarModel";
import { formatMoment } from "@/lib/tasks/formatMoment";
import { ExpandableNote } from "./ExpandableNote";
import { GenerateTasksAction } from "./GenerateTasksAction";
import { ManualStageAction } from "./ManualStageAction";
import { SessionTerminalButton } from "./SessionTerminalButton";

export type TasksBarContext = { detail: TaskDetail; view: TaskSetView; plan: ExecutionPlanState; run: PlanRunControls; reader: boolean; onOpened: () => Promise<void> };

const BUTTON = { type: "button", size: "sm" } as const;
type ActionOptions = { purposes: typeof GENERATE_PURPOSES; primary: boolean; followRun?: boolean };

function renderAction(action: TasksBarAction | null, context: TasksBarContext, options: ActionOptions): ReactNode {
  const { detail, view, plan, run, onOpened } = context;
  const generate = { detail, specs: view.specs, onOpened };
  const runSession = options.followRun ? runSessionId(plan.view) : null;
  const sessionId = runSession ?? latestSessionOf(detail.execution.sessions, options.purposes)?.id;
  if (action === "generate") return <GenerateTasksAction {...generate} />;
  if (action === "regenerate") return <GenerateTasksAction {...generate} regenerate={{ folder: view.set?.folder ?? "" }} />;
  if (action === "view_terminal") return <SessionTerminalButton sessionId={sessionId} primary={options.primary} />;
  if (action === "run") return <ManualStageAction><Button {...BUTTON} disabled={run.busy} onClick={() => void run.start()}>{RUN_PLAN_LABEL}</Button></ManualStageAction>;
  if (action === "pause") return <Button {...BUTTON} variant="secondary" disabled={run.busy} onClick={() => void run.pause()}>{PAUSE_RUN_LABEL}</Button>;
  if (action === "resume") return <ManualStageAction><Button {...BUTTON} disabled={run.busy} onClick={() => void run.resume()}>{RESUME_RUN_LABEL}</Button></ManualStageAction>;
  if (action === "save") return <Button {...BUTTON} disabled={plan.saving} onClick={() => void plan.save()}>{plan.saving ? SAVING_LABEL : SAVE_LABEL}</Button>;
  if (action === "reload") return <Button {...BUTTON} variant="ghost" disabled={plan.saving} onClick={plan.discard}>{RELOAD_LABEL}</Button>;
  return null;
}

function failureMessage({ plan, run }: TasksBarContext): ReactNode {
  const failure = plan.failure ?? run.failure;
  return failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : null;
}

function assemble(model: TasksBarModel, context: TasksBarContext, purposes = GENERATE_PURPOSES): StageBarContent {
  const followRun = purposes === GENERATE_PURPOSES;
  const secondary = model.secondary.map((action) => <Fragment key={action}>{renderAction(action, context, { purposes, primary: false, followRun })}</Fragment>);
  const detail = model.note ? <ExpandableNote key={model.note} text={model.note} /> : undefined;
  return { headline: model.headline, detail, message: failureMessage(context), primary: renderAction(model.primary, context, { purposes, primary: true, followRun }), secondary };
}

export function tasksBarContent(context: TasksBarContext): StageBarContent {
  const session = latestSessionOf(context.detail.execution.sessions, GENERATE_PURPOSES);
  const canEdit = Boolean(context.plan.view?.canEdit) && !context.reader;
  const model = tasksBar({ view: context.view, plan: context.plan.view, dirty: context.plan.dirty, canEdit, reader: context.reader, sessionStatus: session?.status ?? null });
  return assemble(model, context);
}

export function specBarContent(context: TasksBarContext): StageBarContent {
  const model = specBar({ view: context.view, reader: context.reader });
  const content = assemble(model, context, ROUTE_PURPOSES);
  const time = model.capturedAt ? <time dateTime={model.capturedAt} className="font-mono tabular-nums" suppressHydrationWarning>{formatMoment(model.capturedAt)}</time> : undefined;
  return { ...content, detail: time };
}
