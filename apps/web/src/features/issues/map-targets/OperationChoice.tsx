import { Button } from "@/components/ui/button";
import { OPERATION_LABELS } from "./targetCopy";
import type { MapOperation } from "./targetModel";

type Props = { label: string; value: MapOperation; disabled?: boolean; onChange: (operation: MapOperation) => void };

const OPERATIONS = Object.keys(OPERATION_LABELS) as MapOperation[];

export function OperationChoice({ label, value, disabled, onChange }: Props) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {OPERATIONS.map((operation) => (
        <Button key={operation} type="button" size="sm" disabled={disabled} variant={operation === value ? "default" : "outline"} aria-pressed={operation === value} onClick={() => onChange(operation)}>
          {OPERATION_LABELS[operation]}
        </Button>
      ))}
    </div>
  );
}
