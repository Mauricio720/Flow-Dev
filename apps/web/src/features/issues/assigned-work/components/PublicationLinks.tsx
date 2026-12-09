"use client";

import { Button } from "@/components/ui/button";
import { LAST_OPENED_LABEL, OPEN_CONVERSATION_LABEL, pullRequestLabel } from "../publicationCopy";
import { pullNumberOf } from "../publicationModel";
import { useSessionDialog } from "../sessionDialogContext";

export function ConversationLink({ sessionId }: { sessionId: string | null }) {
  const dialog = useSessionDialog();
  if (!dialog || !sessionId) return null;
  return <Button type="button" size="sm" variant="outline" onClick={(event) => dialog.show(sessionId, event.currentTarget)}>{OPEN_CONVERSATION_LABEL}</Button>;
}

export function PullRequestLink({ url, last }: { url: string; last: boolean }) {
  const link = <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline">{pullRequestLabel(pullNumberOf(url))}</a>;
  return last ? <span className="text-sm text-ink-2">{LAST_OPENED_LABEL}: {link}</span> : <span className="text-sm">{link}</span>;
}
