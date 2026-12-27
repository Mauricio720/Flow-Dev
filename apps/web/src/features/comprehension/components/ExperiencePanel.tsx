import { EXPERIENCE_LABEL } from "../comprehensionCopy";
import { illustrationSlots, type ComprehensionView, type ExperienceView } from "../comprehensionModel";
import type { StepChoice } from "../moduleContract";
import { ExperienceNotice } from "./ExperienceNotice";
import { ExperienceSections } from "./ExperienceSections";

type Props = { experience: ExperienceView; source: ComprehensionView["source"]; onRedoIllustration: (key: string) => void; redoOnlyFailed?: boolean; stepChoice?: StepChoice };

export function ExperiencePanel({ experience, source, onRedoIllustration, redoOnlyFailed, stepChoice }: Props) {
  const { content, report } = experience;
  if (!content || !report) return null;
  return (
    <section aria-label={EXPERIENCE_LABEL} className="min-w-0 space-y-4">
      <ExperienceNotice origin={experience.origin} />
      <ExperienceSections key={experience.id} content={content} report={report} files={experience.files} roles={source.profile.roles} literalPanes={experience.literalPanes} illustrations={illustrationSlots(experience)} onRedoIllustration={onRedoIllustration} redoOnlyFailed={redoOnlyFailed} stepChoice={stepChoice} />
    </section>
  );
}
