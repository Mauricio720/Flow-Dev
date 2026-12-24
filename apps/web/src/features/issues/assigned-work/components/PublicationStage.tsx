"use client";

import type { PublicationStageState } from "../hooks/usePublicationStage";
import { PUBLICATION_LOADING, PUBLICATION_STAGE_LABEL } from "../publicationCopy";
import type { TerminalScope } from "../terminalContract";
import { ExecutionTime } from "./ExecutionTime";
import { PublicationFacts } from "./PublicationFacts";
import { PublicationResult } from "./PublicationResult";

type Props = { scope: TerminalScope; stage: PublicationStageState };

const Failure = ({ message }: { message: string }) => <p role="alert" className="text-sm text-destructive">{message}</p>;

export function PublicationStage({ scope, stage }: Props) {
  const { view, failure, branchWarning } = stage;
  if (!view) return failure ? <Failure message={failure} /> : <p role="status" className="text-sm text-ink-2">{PUBLICATION_LOADING}</p>;
  return (
    <section aria-label={PUBLICATION_STAGE_LABEL} className="space-y-8">
      {failure ? <Failure message={failure} /> : null}
      {branchWarning ? <p role="status" className="text-sm text-ink [overflow-wrap:anywhere]">{branchWarning}</p> : null}
      <ExecutionTime scope={scope} refreshKey={view.latest?.state ?? null} />
      <PublicationResult latest={view.latest} />
      <PublicationFacts stage={view} />
    </section>
  );
}
