import { Button } from "@/components/ui/button";
import { MOVE_DOWN_LABEL, MOVE_UP_LABEL, REMOVE_SESSION_LABEL } from "../planCopy";

type Props = { position: number; total: number; onMove: (to: number) => void; onRemove: () => void };

const STEP = 1;
const FIRST_POSITION = 1;

export function PlanSessionOrderActions({ position, total, onMove, onRemove }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" size="sm" variant="secondary" disabled={position === FIRST_POSITION} onClick={() => onMove(position - STEP)}>{MOVE_UP_LABEL}</Button>
      <Button type="button" size="sm" variant="secondary" disabled={position === total} onClick={() => onMove(position + STEP)}>{MOVE_DOWN_LABEL}</Button>
      <Button type="button" size="sm" variant="danger" className="ml-auto" onClick={onRemove}>{REMOVE_SESSION_LABEL}</Button>
    </div>
  );
}
