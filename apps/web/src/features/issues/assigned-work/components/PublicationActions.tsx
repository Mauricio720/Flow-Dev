"use client";

import { useManualActionsHidden } from "../hooks/useManualActionsHidden";
import type { PublicationStageState } from "../hooks/usePublicationStage";
import { useStartedPublicationDialog } from "../hooks/useStartedPublicationDialog";
import { publicationBar, type PublicationBarAction } from "../publicationBarModel";
import type { PublicationStageView } from "../publicationContract";
import { ConversationLink, PullRequestLink } from "./PublicationLinks";
import { PublicationStartAction } from "./PublicationStartAction";
import { WorktreeRemoval } from "./WorktreeRemoval";

type Props = { view: PublicationStageView; stage: PublicationStageState; reader: boolean; onMessage: (message: string | null) => void };

export function PublicationActions({ view, stage, reader, onMessage }: Props) {
  const model = publicationBar({ stage: view, reader });
  const locked = useManualActionsHidden();
  const publishingSessionId = view.latest?.state === "publishing" ? view.latest.sessionId : null;
  const start = useStartedPublicationDialog(stage.start, publishingSessionId);
  const renderAction = (action: PublicationBarAction) => {
    if (action === "remove") return <WorktreeRemoval key={action} onRemove={stage.remove} disabledReason={model.removeDisabledReason} onMessage={onMessage} />;
    if (action === "open_conversation") return <ConversationLink key={action} sessionId={model.sessionId} />;
    if (action === "pull_request") return <PullRequestLink key={action} url={model.pullRequestUrl!} last={view.latest?.state !== "opened"} />;
    return null;
  };
  return (
    <>
      {model.secondary.map(renderAction)}
      {reader || locked ? null : <PublicationStartAction view={view} agents={stage.agents} action={model.primary} start={start} disabledReason={model.primaryDisabledReason} />}
    </>
  );
}
