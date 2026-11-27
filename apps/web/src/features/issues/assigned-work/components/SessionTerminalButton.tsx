"use client";

import { Button } from "@/components/ui/button";
import { sessionShortLabel } from "../executionModel";
import { useSessionDialog } from "../sessionDialogContext";
import { VIEW_TERMINAL_LABEL } from "../sessionDialogCopy";

type Props = { sessionId: string | null | undefined };

export function SessionTerminalButton({ sessionId }: Props) {
  const dialog = useSessionDialog();
  if (!dialog || !sessionId) return null;
  const session = dialog.sessions.find((candidate) => candidate.id === sessionId);
  const status = session ? sessionShortLabel(session, { reader: dialog.reader }) : null;
  return (
    <Button type="button" size="sm" variant="outline" onClick={(event) => dialog.show(sessionId, event.currentTarget)}>
      {VIEW_TERMINAL_LABEL}
      {status ? <>{" "}<span className="font-normal text-ink-2">· {status}</span></> : null}
    </Button>
  );
}
