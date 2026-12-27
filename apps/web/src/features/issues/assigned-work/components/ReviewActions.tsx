"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { allowedActions } from "../automationStageLock";
import type { TaskDetail } from "../contract";
import { useManualActionsHidden } from "../hooks/useManualActionsHidden";
import type { useReviewRequest } from "../hooks/useReviewRequest";
import type { ReviewStage } from "../hooks/useReviewStage";
import type { ReviewGetView } from "../reviewContract";
import { reviewBar, type ReviewBarAction } from "../reviewBarModel";
import { REVIEW_BAR_LABEL, REVIEW_REQUEST_OF, type RequestedBarAction } from "../reviewBarLabels";
import { STOP_CONFIRM_LABEL, STOP_CONFIRM_MESSAGE } from "../reviewCopy";
import type { AgentChoice } from "../terminalContract";
import { ReviewConfirm } from "./ReviewConfirm";
import { ReviewSessionButton } from "./ReviewSessionButton";
import { ReviewStartAction } from "./ReviewStartAction";

type Props = { detail: TaskDetail; view: ReviewGetView; stage: ReviewStage; refresh: () => Promise<void>; controls: ReturnType<typeof useReviewRequest>; retryChoice?: AgentChoice };

const CONFIRMED_ACTION: ReviewBarAction = "stop";
const RETRY_ACTION: ReviewBarAction = "retry";

export function ReviewActions({ detail, view, stage, refresh, controls, retryChoice }: Props) {
  const { cycle } = view;
  const stopTrigger = useRef<HTMLButtonElement>(null);
  const model = reviewBar({ cycle, reader: false });
  const locked = useManualActionsHidden();
  const shown = allowedActions([...model.secondary, ...(model.primary ? [model.primary] : [])], locked);
  const sequence = locked || shown.includes("start") ? shown : [...shown, "start" as const];
  const renderAction = (action: ReviewBarAction) => {
    if (action === "start") return <ReviewStartAction key={action} view={view} start={stage.start} visible={shown.includes(action)} primary={model.primary === action} />;
    if (action === "view_terminal") return <ReviewSessionButton key={action} detail={detail} step={cycle?.step ?? null} onMissing={refresh} primary={model.primary === action} />;
    const requested = action as RequestedBarAction;
    const request = () => (action === CONFIRMED_ACTION ? controls.setConfirming(true) : void controls.run(REVIEW_REQUEST_OF[requested], action === RETRY_ACTION ? retryChoice : undefined));
    return <Button key={action} ref={action === CONFIRMED_ACTION ? stopTrigger : undefined} type="button" size="sm" variant={REVIEW_REQUEST_OF[requested] === "stop" ? "danger" : model.primary === action ? "default" : "outline"} disabled={controls.busy} onClick={request}>{REVIEW_BAR_LABEL[requested]}</Button>;
  };
  return (
    <>
      {sequence.map(renderAction)}
      {controls.confirming ? <ReviewConfirm message={STOP_CONFIRM_MESSAGE} confirmLabel={STOP_CONFIRM_LABEL} trigger={stopTrigger} busy={controls.busy} destructive onConfirm={() => void controls.run(REVIEW_REQUEST_OF.stop)} onCancel={() => controls.setConfirming(false)} /> : null}
    </>
  );
}
