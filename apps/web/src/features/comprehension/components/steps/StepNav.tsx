import { Button } from "@/components/ui/button";
import { NEXT_STEP, PREVIOUS_STEP } from "../../stepCopy";

type Props = { current: number; total: number; onSelect: (index: number) => void };

export function StepNav({ current, total, onSelect }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {current > 0 ? <Button type="button" variant="outline" onClick={() => onSelect(current - 1)}>{PREVIOUS_STEP}</Button> : null}
      {current < total - 1 ? <Button type="button" onClick={() => onSelect(current + 1)}>{NEXT_STEP}</Button> : null}
    </div>
  );
}
