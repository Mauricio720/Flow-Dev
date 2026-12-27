"use client";

import type { ExperienceContentV2 } from "@flow-dev/api";
import { useStepChoice } from "../../hooks/useStepChoice";
import type { ModuleAccess, StepChoice } from "../../moduleContract";
import { stepPositionText } from "../../stepCopy";
import { StepNav } from "./StepNav";
import { StepPanel } from "./StepPanel";
import { StepTrail } from "./StepTrail";

type Steps = NonNullable<ExperienceContentV2["steps"]>;
type Props = { steps: Steps; content: ExperienceContentV2; access: ModuleAccess; choice?: StepChoice };

export function StepReading({ steps, content, access, choice }: Props) {
  const { index, go, headingRef } = useStepChoice(choice);
  const step = steps[index] ?? steps[0]!;
  const section = content.sections.find(({ id }) => id === step.id);
  const goal = index === 0 ? content.goal ?? null : null;
  return (
    <div className="min-w-0 space-y-6">
      <StepTrail steps={steps} current={index} onSelect={go} />
      <StepPanel key={step.id} step={step} goal={goal} section={section} access={access} position={stepPositionText(index, steps.length)} headingRef={headingRef} />
      <StepNav current={index} total={steps.length} onSelect={go} />
    </div>
  );
}
