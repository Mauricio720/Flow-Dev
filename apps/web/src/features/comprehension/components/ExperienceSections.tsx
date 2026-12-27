"use client";

import type { ExperienceSectionsProps, ModuleAccess } from "../moduleContract";
import { citedUnitIds } from "../moduleUnits";
import { EvidencePanel } from "./evidence/EvidencePanel";
import { useEvidencePanel } from "./evidence/useEvidencePanel";
import { AllUnits } from "./limits/AllUnits";
import { ReadingLimits } from "./limits/ReadingLimits";
import { SectionView } from "./sections/SectionView";
import { StepReading } from "./steps/StepReading";

function moduleAccess(props: ExperienceSectionsProps, openEvidence: ModuleAccess["openEvidence"]): ModuleAccess {
  return {
    unitsById: new Map(props.content.units.map((unit) => [unit.id, unit])),
    doubtfulForce: new Set(props.report.doubtfulForce),
    literalPanes: new Set(props.literalPanes),
    openEvidence,
    questionsById: new Map((props.content.plan?.questions ?? []).map((question) => [question.id, question])),
    illustrations: props.illustrations,
    onRedoIllustration: props.onRedoIllustration,
    redoOnlyFailed: props.redoOnlyFailed,
  };
}

export function ExperienceSections(props: ExperienceSectionsProps) {
  const panel = useEvidencePanel();
  const access = moduleAccess(props, panel.openEvidence);
  const { content, report } = props;
  const partial = !content.steps && !content.plan && !content.sections.length;
  return (
    <div className="min-w-0 space-y-10">
      {content.steps ? <StepReading steps={content.steps} content={content} access={access} choice={props.stepChoice} /> : content.sections.map((section, index) => <SectionView key={section.id} section={section} opening={index === 0 && section.opening ? content.plan : null} access={access} />)}
      <AllUnits units={content.units} cited={citedUnitIds(content)} partial={partial} access={access} locations={report.locations} onViewSource={panel.openSource} />
      <ReadingLimits collapsed={Boolean(content.steps)} report={report} roles={props.roles} files={props.files} onViewSource={panel.openSource} />
      <EvidencePanel panel={panel} files={props.files} access={access} locations={report.locations} />
    </div>
  );
}
