"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { RegressionRequestControls } from "../hooks/useRegressionRequest";
import type { RegressionBarAction } from "../regressionBarModel";
import type { RegressionAction } from "../regressionContract";
import { REGRESSION_ACTION_LABEL, REGRESSION_CONFIRM } from "../regressionCopy";
import { ReviewConfirm } from "./ReviewConfirm";

export type RegressionRequestedAction = Exclude<RegressionBarAction, "start" | "rerun" | "retry">;
type Props = { action: RegressionRequestedAction; primary: boolean; controls: RegressionRequestControls; onMessage: (message: string | null) => void };

const ACTION_REQUEST: Record<RegressionRequestedAction, RegressionAction> = { fix: "fix", accept: "accept", accept_without_result: "accept", accept_changes: "accept", stop: "stop" };
const DESTRUCTIVE_ACTION: RegressionRequestedAction = "stop";

export function RegressionActions({ action, primary, controls, onMessage }: Props) {
  const [confirming, setConfirming] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const confirm = action === "fix" ? null : REGRESSION_CONFIRM[action];
  const run = async () => {
    setConfirming(false);
    onMessage(null);
    onMessage(await controls.run(ACTION_REQUEST[action]));
    requestAnimationFrame(() => trigger.current?.focus());
  };
  return (
    <>
      <Button ref={trigger} type="button" size="sm" variant={action === DESTRUCTIVE_ACTION ? "danger" : primary ? "default" : "outline"} disabled={controls.busy} onClick={() => (confirm ? setConfirming(true) : void run())}>{REGRESSION_ACTION_LABEL[action]}</Button>
      {confirming && confirm ? <ReviewConfirm message={confirm.message} confirmLabel={confirm.label} trigger={trigger} busy={controls.busy} destructive={action === DESTRUCTIVE_ACTION} onConfirm={() => void run()} onCancel={() => setConfirming(false)} /> : null}
    </>
  );
}
