"use client";

import { Button } from "@/components/ui/button";
import type { PublicationStageView } from "../publicationContract";
import { LAST_OPENED_LABEL, OPEN_CONVERSATION_LABEL, pullRequestLabel, removedByText } from "../publicationCopy";
import { publicationHeadline, pullNumberOf, shownPullRequestUrl } from "../publicationModel";
import { useSessionDialog } from "../sessionDialogContext";

type Props = { stage: PublicationStageView };

function ConversationLink({ sessionId }: { sessionId: string | null }) {
  const dialog = useSessionDialog();
  if (!dialog || !sessionId) return null;
  return <Button type="button" size="sm" variant="outline" onClick={(event) => dialog.show(sessionId, event.currentTarget)}>{OPEN_CONVERSATION_LABEL}</Button>;
}

function PullRequestLink({ stage }: Props) {
  const url = shownPullRequestUrl(stage);
  if (!url) return null;
  const link = <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline">{pullRequestLabel(pullNumberOf(url))}</a>;
  return stage.latest?.state === "opened" ? <p className="text-sm">{link}</p> : <p className="text-sm text-ink-2">{LAST_OPENED_LABEL}: {link}</p>;
}

export function PublicationStatus({ stage }: Props) {
  const latest = stage.latest;
  const worktree = stage.worktree;
  return (
    <div className="space-y-2">
      <div aria-live="polite" className="space-y-1">
        <p className="text-base font-semibold text-ink">{publicationHeadline(stage)}</p>
        {latest?.state === "blocked" && latest.reason ? <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{latest.reason}</p> : null}
        {worktree?.removedAt ? <p className="text-sm text-ink-2">{removedByText(worktree.removedBy, worktree.removedAt)}</p> : null}
      </div>
      <PullRequestLink stage={stage} />
      {latest?.state === "publishing" ? <ConversationLink sessionId={latest.sessionId} /> : null}
    </div>
  );
}
