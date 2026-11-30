"use client";

import type { RefObject } from "react";
import { QA_START_ANYWAY_LABEL, QA_STOP_CONFIRM_LABEL, QA_STOP_CONFIRM_MESSAGE, qaOpenSessionsConfirmText } from "../qaCopy";
import { ReviewConfirm } from "./ReviewConfirm";

export type QaConfirmKind = { kind: "sessions"; count: number } | { kind: "stop" };
type Props = { confirm: QaConfirmKind; trigger?: RefObject<HTMLButtonElement | null>; busy?: boolean; onConfirm: () => void; onCancel: () => void };

export function QaConfirm({ confirm, trigger, busy, onConfirm, onCancel }: Props) {
  const stopping = confirm.kind === "stop";
  const message = stopping ? QA_STOP_CONFIRM_MESSAGE : qaOpenSessionsConfirmText(confirm.count);
  const label = stopping ? QA_STOP_CONFIRM_LABEL : QA_START_ANYWAY_LABEL;
  return <ReviewConfirm message={message} confirmLabel={label} trigger={trigger} busy={busy} destructive={stopping} onConfirm={onConfirm} onCancel={onCancel} />;
}
