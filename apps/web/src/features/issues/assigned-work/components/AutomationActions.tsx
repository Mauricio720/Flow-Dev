"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { AutomationStage, AutomationView } from "../automationContract";
import { AUTOMATION_CANCEL_CONFIRM, AUTOMATION_CANCEL_LABEL, AUTOMATION_CONVERSATION_LABEL, AUTOMATION_KEEP_LABEL, AUTOMATION_PAUSE_LABEL, AUTOMATION_RESUME_LABEL, goToStageLabel } from "../automationCopy";
import { ReviewConfirm } from "./ReviewConfirm";

export type AutomationHandlers = { onPause: () => void; onResume: () => void; onCancel: () => void; onShowStage: (stage: AutomationStage) => void; onShowSession: (sessionId: string) => void };
type Props = AutomationHandlers & { automation: AutomationView; busy: boolean; editAction?: ReactNode };

function MainAction({ automation, busy, onPause, onResume, onShowStage }: Props) {
  const decideAt = automation.pause?.decideAt;
  if (automation.state === "running") return <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onPause}>{AUTOMATION_PAUSE_LABEL}</Button>;
  if (decideAt) return <Button type="button" size="sm" onClick={() => onShowStage(decideAt)}>{goToStageLabel(decideAt)}</Button>;
  return <Button type="button" size="sm" disabled={busy} onClick={onResume}>{AUTOMATION_RESUME_LABEL}</Button>;
}

function CancelAction({ busy, onCancel }: Pick<Props, "busy" | "onCancel">) {
  const [confirming, setConfirming] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const confirm = () => {
    setConfirming(false);
    onCancel();
  };
  return (
    <>
      <Button ref={trigger} type="button" size="sm" variant="danger" disabled={busy} onClick={() => setConfirming(true)}>{AUTOMATION_CANCEL_LABEL}</Button>
      {confirming ? <ReviewConfirm message={AUTOMATION_CANCEL_CONFIRM} confirmLabel={AUTOMATION_CANCEL_LABEL} cancelLabel={AUTOMATION_KEEP_LABEL} destructive trigger={trigger} onConfirm={confirm} onCancel={() => setConfirming(false)} /> : null}
    </>
  );
}

export function AutomationMainActions(props: Props) {
  const { automation, onShowSession } = props;
  const sessionId = automation.needsAnswer ? automation.sessionId : null;
  return (
    <>
      {sessionId ? <Button type="button" size="sm" onClick={() => onShowSession(sessionId)}>{AUTOMATION_CONVERSATION_LABEL}</Button> : null}
      <MainAction {...props} />
    </>
  );
}

export function AutomationOtherActions({ busy, editAction, onCancel }: Pick<Props, "busy" | "editAction" | "onCancel">) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {editAction}
      <CancelAction busy={busy} onCancel={onCancel} />
    </div>
  );
}
