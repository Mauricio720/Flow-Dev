import { useId } from "react";
import { Button } from "@/components/ui/button";
import type { MapProposal } from "../mapReconciliationClient";
import { MAP_CANCEL, MAP_REMOVAL_CHANGED, MAP_REMOVAL_CONFIRM, MAP_REMOVAL_HINT, MAP_REMOVAL_TITLE } from "../mapReconciliationCopy";

type Props = { removal: NonNullable<MapProposal["removal"]>; changed: boolean; busy: boolean; onConfirm: () => void; onCancel: () => void };

export function MapRemovalConfirm({ removal, changed, busy, onConfirm, onCancel }: Props) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-2 rounded-lg border border-state-error/40 bg-surface px-3 py-2">
      <h4 id={id} className="text-sm font-semibold text-ink">{MAP_REMOVAL_TITLE}</h4>
      <p className="text-xs text-ink-2">{MAP_REMOVAL_HINT}</p>
      {changed && <p role="alert" className="text-sm text-state-attention-ink">{MAP_REMOVAL_CHANGED}</p>}
      <ul className="list-disc pl-5 text-sm text-ink">{removal.items.map((item) => <li key={item.id} className="break-words">{item.label}</li>)}</ul>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="destructive" autoFocus disabled={busy} onClick={onConfirm}>{MAP_REMOVAL_CONFIRM}</Button>
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onCancel}>{MAP_CANCEL}</Button>
      </div>
    </section>
  );
}
