import { Button } from "@/components/ui/button";
import type { MapPendingRemoval } from "../mapContract";
import { CANCEL, REMOVAL_CHANGED, REMOVAL_HINT, REMOVAL_KINDS, REMOVAL_TITLE, removeLabel } from "./chatCopy";
import { useRemoval } from "./useRemoval";

type Props = { projectId: string; pending: MapPendingRemoval; readOnly: boolean; onResolved: () => Promise<void> };

export function RemovalCard({ projectId, pending, readOnly, onResolved }: Props) {
  const removal = useRemoval(projectId, onResolved);
  const { items, listHash } = pending.removal;
  return (
    <section aria-label={REMOVAL_TITLE} className="space-y-2 rounded-lg border border-state-error/40 bg-surface px-3 py-2">
      <h3 className="text-sm font-semibold text-ink">{REMOVAL_TITLE}</h3>
      <p className="text-xs text-ink-2">{REMOVAL_HINT}</p>
      {removal.changedHash === listHash ? <p role="alert" className="text-sm text-state-attention-ink">{REMOVAL_CHANGED}</p> : null}
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.id} className="flex items-baseline gap-2 text-sm">
            <span className="shrink-0 text-xs text-ink-3">{REMOVAL_KINDS[item.kind]}</span>
            <span className="break-words text-ink">{item.label}</span>
          </li>
        ))}
      </ul>
      {removal.error ? <p role="alert" className="text-sm text-state-error-ink">{removal.error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="destructive" disabled={readOnly || removal.busy} onClick={() => void removal.confirm(pending)}>{removeLabel(items.length)}</Button>
        <Button type="button" size="sm" variant="outline" disabled={removal.busy} onClick={() => void removal.discard(pending)}>{CANCEL}</Button>
      </div>
    </section>
  );
}
