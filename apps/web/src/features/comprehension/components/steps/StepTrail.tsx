import type { ReadingStep } from "@flow-dev/api";
import { STEPS_LABEL } from "../../stepCopy";

type Props = { steps: ReadingStep[]; current: number; onSelect: (index: number) => void };

const STEP_CLASS = "rounded-full border border-line px-3 py-1.5 text-sm text-ink-2 hover:bg-accent hover:text-ink aria-[current=step]:border-ink aria-[current=step]:bg-raised aria-[current=step]:font-semibold aria-[current=step]:text-ink";

export function StepTrail({ steps, current, onSelect }: Props) {
  return (
    <nav aria-label={STEPS_LABEL}>
      <ol className="flex flex-wrap gap-2">
        {steps.map((step, index) => (
          <li key={step.id}>
            <button type="button" aria-current={index === current ? "step" : undefined} onClick={() => onSelect(index)} className={STEP_CLASS}>{index + 1}. {step.label}</button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
