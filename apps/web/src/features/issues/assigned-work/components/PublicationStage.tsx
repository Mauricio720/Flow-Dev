"use client";

import type { PublicationStageState } from "../hooks/usePublicationStage";
import { useStartedPublicationDialog } from "../hooks/useStartedPublicationDialog";
import { PUBLICATION_LOADING, PUBLICATION_STAGE_LABEL } from "../publicationCopy";
import { visibleActions } from "../publicationModel";
import { PublicationFacts } from "./PublicationFacts";
import { PublicationForm } from "./PublicationForm";
import { PublicationResult } from "./PublicationResult";
import { PublicationStatus } from "./PublicationStatus";
import { WorktreeRemoval } from "./WorktreeRemoval";

type Props = { reader: boolean; stage: PublicationStageState };

const Failure = ({ message }: { message: string }) => <p role="alert" className="text-sm text-destructive">{message}</p>;

export function PublicationStage({ reader, stage }: Props) {
  const { view, failure, branchWarning } = stage;
  const publishing = view?.latest?.state === "publishing" ? view.latest.sessionId : null;
  const start = useStartedPublicationDialog(stage.start, publishing);
  if (!view) return failure ? <Failure message={failure} /> : <p role="status" className="text-sm text-ink-2">{PUBLICATION_LOADING}</p>;
  const actions = visibleActions(view, reader);
  const startAction = actions.find((action) => action !== "remove");
  return (
    <section aria-label={PUBLICATION_STAGE_LABEL} className="space-y-8">
      {failure ? <Failure message={failure} /> : null}
      <PublicationStatus stage={view} />
      {branchWarning ? <p role="status" className="text-sm text-ink [overflow-wrap:anywhere]">{branchWarning}</p> : null}
      <PublicationResult latest={view.latest} />
      {startAction ? <PublicationForm key={view.latest?.id ?? "none"} stage={view} agents={stage.agents} action={startAction} onStart={start} /> : <PublicationFacts stage={view} />}
      {actions.includes("remove") ? <WorktreeRemoval stage={view} onRemove={stage.remove} /> : null}
    </section>
  );
}
