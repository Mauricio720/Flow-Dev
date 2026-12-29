"use client";

import { useId, useState, type ReactNode } from "react";
import { WORK_DOCUMENT_SOURCE, workDocumentRef, type WorkDocumentRef } from "@flow-dev/api/schemas/workDocument";
import { XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ExperiencePanel, useAutomaticComprehension, type AutomaticComprehension, type StepChoice } from "@/features/comprehension";
import { ARTIFACT_CLOSE_LABEL } from "../artifactCopy";
import { DOCUMENT_LOADING, DOCUMENT_NOT_READY } from "../documentReadingCopy";
import { hasReadableExperience } from "../documentReadingModel";
import { useDocumentMode } from "../hooks/useDocumentMode";
import { DocumentModeTabs, documentPanelId, documentTabId } from "./DocumentModeTabs";
import { DocumentState } from "./DocumentState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Props = { projectId: string; document: WorkDocumentRef; version: string; notice?: string; awaitsExperience?: boolean; onClose?: () => void; children: ReactNode };

type Step = { experienceId: string; index: number };
type ExperienceProps = { reading: AutomaticComprehension; notice?: string; step: Step | null; onStep: (step: Step) => void };

function Experience({ reading, notice, step, onStep }: ExperienceProps) {
  const { view, redoIllustration } = reading;
  const experience = view?.experience;
  if (!view || !experience || !hasReadableExperience(view)) return <p className="text-sm text-ink-2">{DOCUMENT_NOT_READY}</p>;
  const choice: StepChoice = { index: step?.experienceId === experience.id ? step.index : 0, select: (index) => onStep({ experienceId: experience.id, index }) };
  return (
    <div className="space-y-4">
      {notice ? <p role="note" className="text-sm text-ink-2">{notice}</p> : null}
      <ExperiencePanel experience={experience} source={view.source} onRedoIllustration={(key) => void redoIllustration(experience.id, key)} redoOnlyFailed stepChoice={choice} />
    </div>
  );
}

function OpenDocument({ projectId, document, version, notice, awaitsExperience, onClose, children }: Props) {
  const scopeId = useId();
  const reading = useAutomaticComprehension({ projectId, sourceType: WORK_DOCUMENT_SOURCE, ref: workDocumentRef(document) }, version);
  const { mode, pick, arrived } = useDocumentMode(reading, awaitsExperience);
  const [step, setStep] = useState<Step | null>(null);
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <DocumentModeTabs scopeId={scopeId} mode={mode} onPick={pick} />
        <DocumentState reading={reading} arrived={arrived} />
        {onClose ? <Button type="button" size="icon-sm" variant="ghost" aria-label={ARTIFACT_CLOSE_LABEL} onClick={onClose}><XIcon /></Button> : null}
      </div>
      <div id={documentPanelId(scopeId)} role="tabpanel" {...(mode ? { "aria-labelledby": documentTabId(scopeId, mode) } : { "aria-label": DOCUMENT_LOADING })}>
        {mode === null ? <LoadingSkeleton label={DOCUMENT_LOADING} shape="document" /> : null}
        {mode === "experience" ? <Experience reading={reading} notice={notice} step={step} onStep={setStep} /> : null}
        {mode === "text" ? children : null}
      </div>
    </div>
  );
}

export function DocumentReading(props: Props) {
  return <OpenDocument key={workDocumentRef(props.document)} {...props} />;
}
