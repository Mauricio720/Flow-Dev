"use client";

import { useContext } from "react";
import type { PublicationStageState } from "../hooks/usePublicationStage";
import { PUBLICATION_LOADING, PUBLICATION_STAGE_LABEL } from "../publicationCopy";
import { RegressionRerunContext } from "../regressionRerunContext";
import type { TerminalScope } from "../terminalContract";
import { BaseCheckNotice } from "./BaseCheckNotice";
import { ExecutionTime } from "./ExecutionTime";
import { MapReconciliationSection } from "./MapReconciliationSection";
import { PublicationFacts } from "./PublicationFacts";
import { PublicationResult } from "./PublicationResult";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Props = { scope: TerminalScope; stage: PublicationStageState };

const Failure = ({ message }: { message: string }) => <p role="alert" className="text-sm text-destructive">{message}</p>;

export function PublicationStage({ scope, stage }: Props) {
  const { view, failure, branchWarning } = stage;
  const rerun = useContext(RegressionRerunContext);
  if (!view) return failure ? <Failure message={failure} /> : <LoadingSkeleton label={PUBLICATION_LOADING} shape="document" />;
  return (
    <section aria-label={PUBLICATION_STAGE_LABEL} className="space-y-8">
      {failure ? <Failure message={failure} /> : null}
      {branchWarning ? <p role="status" className="text-sm text-ink [overflow-wrap:anywhere]">{branchWarning}</p> : null}
      <BaseCheckNotice check={view.baseCheck} rerun={rerun} />
      <ExecutionTime scope={scope} refreshKey={view.latest?.state ?? null} />
      <MapReconciliationSection scope={scope} onSettled={stage.read} />
      <PublicationResult latest={view.latest} />
      <PublicationFacts stage={view} />
    </section>
  );
}
