"use client";

import { useId, type RefObject } from "react";
import type { Goal, ReadingStep, Section } from "@flow-dev/api";
import type { ModuleAccess } from "../../moduleContract";
import { stepSummaryLabel } from "../../stepCopy";
import { EvidenceButton } from "../evidence/EvidenceButton";
import { GoalAnswers } from "./GoalAnswers";
import { StepModules } from "./StepModules";

type Props = { step: ReadingStep; goal: Goal | null; section: Section | undefined; access: ModuleAccess; position: string; headingRef: RefObject<HTMLHeadingElement | null> };

export function StepPanel({ step, goal, section, access, position, headingRef }: Props) {
  const headingId = useId();
  const { label, summary, empty } = step;
  return (
    <section aria-labelledby={headingId} className="@container min-w-0 space-y-5">
      <header className="space-y-1">
        <p className="text-sm text-ink-2">{position}</p>
        <h2 ref={headingRef} id={headingId} tabIndex={-1} className="text-xl font-semibold text-ink outline-none focus-visible:underline focus-visible:underline-offset-4">{label}</h2>
      </header>
      {empty ? <p className="text-[15px] text-ink-2">{empty}</p> : null}
      {summary ? <p className="max-w-[65ch] text-[17px] leading-relaxed text-ink [overflow-wrap:anywhere]">{summary.text} <EvidenceButton label={stepSummaryLabel(label)} unitIds={summary.unitIds} access={access} /></p> : null}
      {goal ? <GoalAnswers goal={goal} label={label} access={access} /> : null}
      {section ? <StepModules section={section} withMain={!goal} access={access} /> : null}
    </section>
  );
}
