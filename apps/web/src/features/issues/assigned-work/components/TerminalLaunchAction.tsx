"use client";

import { useRef, useState } from "react";
import type { TaskDetail } from "../contract";
import { isDirectRoute } from "../executionReviewModel";
import { useSessionDialog } from "../sessionDialogContext";
import type { TerminalOpened } from "../terminalContract";
import { TERMINAL_ACTION_LABEL, unavailableImagesNotice } from "../terminalCopy";
import { BarAction } from "./BarAction";
import { TerminalLaunchDialog } from "./TerminalLaunchDialog";

type Props = { detail: TaskDetail; onOpened: () => Promise<void> | void; disabledReason?: string };

export function TerminalLaunchAction({ detail, onOpened, disabledReason }: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const dialog = useSessionDialog();
  const opened = (result: TerminalOpened) => {
    setNotice(result.unavailableIssueImages > 0 ? unavailableImagesNotice(result.unavailableIssueImages) : null);
    dialog?.show(result.sessionId, trigger.current);
    void onOpened();
  };
  return (
    <>
      <BarAction ref={trigger} type="button" size="sm" disabled={detail.worktree.mode === null} disabledReason={detail.worktree.mode === null ? disabledReason : undefined} onClick={() => setOpen(true)}>{TERMINAL_ACTION_LABEL}</BarAction>
      {open && <TerminalLaunchDialog projectId={detail.task.projectId} taskId={detail.task.id} purpose={{ kind: "route", reviewable: isDirectRoute(detail) }} trigger={trigger} onClose={() => setOpen(false)} onOpened={opened} />}
      {notice && <p role="status" className="basis-full text-sm text-ink-2">{notice}</p>}
    </>
  );
}
