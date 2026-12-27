"use client";

import { formatMoment } from "@/lib/tasks/formatMoment";
import type { SessionDocumentsState } from "../hooks/useSessionDocuments";
import type { SessionDocument } from "../sessionDocumentsModel";
import { NEW_DOCUMENT_LABEL, SESSION_DOCUMENTS_LABEL } from "../sessionWorkspaceCopy";

type ItemProps = { item: SessionDocument; current: boolean; fresh: boolean; onPick: (id: string) => void };

const ITEM_FRAME = "flex h-full max-w-56 flex-col items-start rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-ink/5 focus-visible:-outline-offset-2 aria-[current]:bg-raised aria-[current]:ring-1 aria-[current]:ring-line";

function DocumentItem({ item, current, fresh, onPick }: ItemProps) {
  return (
    <li className="shrink-0">
      <button type="button" title={item.path} aria-current={current ? "true" : undefined} onClick={() => onPick(item.id)} className={ITEM_FRAME}>
        <span className="flex max-w-full items-center gap-1.5 text-sm font-medium text-ink">
          <span className="truncate">{item.label}</span>
          {fresh ? <span className="shrink-0 rounded-full bg-state-ok-wash px-1.5 text-xs text-state-ok-ink">{NEW_DOCUMENT_LABEL}</span> : null}
        </span>
        <time dateTime={item.updatedAt} suppressHydrationWarning className="font-mono text-xs tabular-nums text-ink-3">{formatMoment(item.updatedAt)}</time>
      </button>
    </li>
  );
}

export function SessionDocumentList({ state }: { state: SessionDocumentsState }) {
  return (
    <ul aria-label={SESSION_DOCUMENTS_LABEL} className="flex shrink-0 gap-1 overflow-x-auto border-b border-line bg-surface px-3 py-1.5">
      {state.documents.map((item) => <DocumentItem key={item.id} item={item} current={item.id === state.active?.id} fresh={state.isNew(item)} onPick={state.pick} />)}
    </ul>
  );
}
