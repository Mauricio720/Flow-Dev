"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { QaRequestControls } from "../hooks/useQaRequest";
import type { QaBarAction } from "../qaBarModel";
import type { QaAction, QaCycleView } from "../qaContract";
import { END_QA_LABEL, QA_ACCEPT_LABEL, QA_FIX_LABEL, STOP_QA_LABEL } from "../qaCopy";
import { QaConfirm } from "./QaConfirm";

export type QaRequestedAction = Exclude<QaBarAction, "start" | "retry" | "view_terminal">;
type Props = { action: QaRequestedAction; primary: boolean; cycle: QaCycleView; controls: QaRequestControls; onMessage: (message: string | null) => void };

const ACTION_LABEL: Record<QaRequestedAction, string> = { accept: QA_ACCEPT_LABEL, fix: QA_FIX_LABEL, end: END_QA_LABEL, stop: STOP_QA_LABEL };
const ACTION_REQUEST: Record<QaRequestedAction, QaAction> = { accept: "accept", fix: "fix", end: "stop", stop: "stop" };
const CONFIRMED_ACTION: QaRequestedAction = "stop";

export function QaActions({ action, primary, controls, onMessage }: Props) {
  const [confirming, setConfirming] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const run = async () => {
    setConfirming(false);
    onMessage(null);
    onMessage(await controls.run(ACTION_REQUEST[action]));
  };
  const click = () => (action === CONFIRMED_ACTION ? setConfirming(true) : void run());
  return (
    <>
      <Button ref={trigger} type="button" size="sm" variant={ACTION_REQUEST[action] === "stop" ? "danger" : primary ? "default" : "outline"} disabled={controls.busy} onClick={click}>{ACTION_LABEL[action]}</Button>
      {confirming ? <QaConfirm confirm={{ kind: "stop" }} trigger={trigger} busy={controls.busy} onConfirm={() => void run()} onCancel={() => setConfirming(false)} /> : null}
    </>
  );
}
