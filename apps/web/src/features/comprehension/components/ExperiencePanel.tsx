"use client";

import { useState } from "react";
import { EXPERIENCE_LABEL } from "../comprehensionCopy";
import { illustrationSlots, type ComprehensionView, type ExperienceView } from "../comprehensionModel";
import { ExperienceBlocks } from "./ExperienceBlocks";
import { FidelityReport } from "./FidelityReport";
import { SourceViewer, type SourceTarget } from "./SourceViewer";

type Props = { experience: ExperienceView; source: ComprehensionView["source"]; onRedoIllustration: (key: string) => void };

export function ExperiencePanel({ experience, source, onRedoIllustration }: Props) {
  const [target, setTarget] = useState<SourceTarget | null>(null);
  const { content, report } = experience;
  if (!content || !report) return null;
  const openEvidence = (unitId: string, index: number) => {
    const location = report.locations[unitId]?.[index];
    if (location) setTarget({ path: location.path, range: location });
  };
  return (
    <section aria-label={EXPERIENCE_LABEL} className="space-y-6">
      <ExperienceBlocks key={experience.id} content={content} report={report} illustrations={illustrationSlots(experience)} onOpenSource={openEvidence} onRedoIllustration={onRedoIllustration} />
      <FidelityReport report={report} roles={source.profile.roles} unread={source.unread} onOpenSection={setTarget} />
      <SourceViewer files={experience.files} target={target} onClose={() => setTarget(null)} />
    </section>
  );
}
