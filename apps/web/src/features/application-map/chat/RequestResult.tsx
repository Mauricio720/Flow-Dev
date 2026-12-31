import type { ReactNode } from "react";
import type { MapRequestResult, MapView } from "../mapContract";
import { findItem, itemName } from "../mapNames";
import { ACTION_LABELS, APPLIED_TITLE, REFUSED_TITLE } from "./chatCopy";

type Props = { map: MapView; result: MapRequestResult; onOpen: (itemId: string) => void };

function ResultList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="space-y-1">
      <h3 className="text-xs font-semibold text-ink-2">{title}</h3>
      <ul className="space-y-1">{children}</ul>
    </section>
  );
}

function AppliedItem({ map, change, onOpen }: { map: MapView; change: MapRequestResult["applied"][number]; onOpen: Props["onOpen"] }) {
  const { entity, connection } = findItem(map, change.itemId);
  const name = itemName(map, change.itemId, change.label);
  return (
    <li className="flex items-baseline gap-2 text-sm">
      <span className="shrink-0 text-xs text-ink-3">{ACTION_LABELS[change.action]}</span>
      {entity || connection
        ? <button type="button" onClick={() => onOpen(change.itemId)} className="rounded text-left break-words text-ink underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-project">{name}</button>
        : <span className="break-words text-ink">{name}</span>}
    </li>
  );
}

export function RequestResult({ map, result, onOpen }: Props) {
  if (!result.applied.length && !result.refused.length) return null;
  return (
    <div className="space-y-2">
      {result.applied.length ? <ResultList title={APPLIED_TITLE}>{result.applied.map((change) => <AppliedItem key={change.revision} map={map} change={change} onOpen={onOpen} />)}</ResultList> : null}
      {result.refused.length ? (
        <ResultList title={REFUSED_TITLE}>
          {result.refused.map((refused, index) => (
            <li key={index} className="text-sm break-words text-ink">
              {itemName(map, refused.label, refused.label)}
              <span className="block text-xs text-state-attention-ink">{refused.reason}</span>
            </li>
          ))}
        </ResultList>
      ) : null}
    </div>
  );
}
