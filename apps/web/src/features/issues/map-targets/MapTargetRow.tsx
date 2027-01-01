import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OperationChoice } from "./OperationChoice";
import { INTENT_LABEL, OPERATION_GROUP, OPERATION_LABELS, REMOVE_TARGET, targetTypeLabel } from "./targetCopy";
import { MAX_INTENT, type MapOperation, type TargetKind, type TargetPatch } from "./targetModel";

export type RowTarget = { kind: TargetKind; name: string; type: string | null; operation: MapOperation; intent: string };

type Props = { target: RowTarget; title?: ReactNode; onChange?: (patch: TargetPatch) => void; onRemove?: () => void; children?: ReactNode };

function TargetFields({ target, onChange }: { target: RowTarget; onChange: (patch: TargetPatch) => void }) {
  return (
    <div className="space-y-2">
      <OperationChoice label={`${OPERATION_GROUP} de ${target.name}`} value={target.operation} onChange={(operation) => onChange({ operation })} />
      <Input aria-label={`${INTENT_LABEL} de ${target.name}`} value={target.intent} maxLength={MAX_INTENT} aria-invalid={!target.intent.trim()} onChange={(event) => onChange({ intent: event.target.value })} />
    </div>
  );
}

export function MapTargetRow({ target, title, onChange, onRemove, children }: Props) {
  return (
    <li className="space-y-2 rounded-md border border-line px-3 py-2.5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        {!onChange && <span className="font-semibold">{OPERATION_LABELS[target.operation]}</span>}
        <span className="font-medium [overflow-wrap:anywhere]">{title ?? target.name}</span>
        <span className="text-xs text-ink-3">{targetTypeLabel(target.kind, target.type)}</span>
        {onRemove && <Button type="button" variant="danger-ghost" size="sm" aria-label={`${REMOVE_TARGET} ${target.name}`} onClick={onRemove} className="ml-auto">{REMOVE_TARGET}</Button>}
      </p>
      {onChange ? <TargetFields target={target} onChange={onChange} /> : <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{target.intent}</p>}
      {children}
    </li>
  );
}
