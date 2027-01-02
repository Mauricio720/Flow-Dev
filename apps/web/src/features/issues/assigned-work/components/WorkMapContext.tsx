"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { RETRY } from "../../map-targets/targetCopy";
import { useMapContextText, useWorkMapContext, type MapContextVersion } from "../hooks/useWorkMapContext";
import { CONTEXT_CLOSE, CONTEXT_EMPTY, CONTEXT_FAILED, CONTEXT_LOADING, CONTEXT_OPEN, CONTEXT_TEXT_FAILED, CONTEXT_TEXT_LOADING, CONTEXT_TITLE, contextVersionTitle, missingGuideText, purposeLabel } from "../mapContextCopy";

type Scope = { projectId: string; taskId: string };

function Deliveries({ deliveries }: { deliveries: MapContextVersion["deliveries"] }) {
  return (
    <ul className="space-y-0.5">
      {deliveries.map((delivery) => (
        <li key={delivery.deliveryId} className="text-sm text-ink-2">
          {purposeLabel(delivery.purpose)} · <time dateTime={String(delivery.deliveredAt)}>{new Date(delivery.deliveredAt).toLocaleString("pt-BR")}</time>
          {delivery.missingGuides.length > 0 && <span className="block text-xs break-words text-ink-3">{missingGuideText(delivery.missingGuides)}</span>}
        </li>
      ))}
    </ul>
  );
}

function Version({ projectId, taskId, version }: Scope & { version: MapContextVersion }) {
  const text = useMapContextText(projectId, taskId, version.number);
  const title = contextVersionTitle(version.number);
  return (
    <li className="space-y-1 border-t border-line pt-2">
      <h3 className="text-sm font-medium text-ink">{title}</h3>
      <Deliveries deliveries={version.deliveries} />
      <Button type="button" variant="outline" size="sm" aria-expanded={text.open} aria-label={`${text.open ? CONTEXT_CLOSE : CONTEXT_OPEN} da ${title.toLowerCase()}`} onClick={() => void text.toggle()}>{text.open ? CONTEXT_CLOSE : CONTEXT_OPEN}</Button>
      {text.open && text.failed && <p role="alert" className="text-sm text-destructive">{CONTEXT_TEXT_FAILED}</p>}
      {text.open && !text.failed && text.content === null && <p role="status" className="text-sm text-ink-2">{CONTEXT_TEXT_LOADING}</p>}
      {text.open && text.content !== null && <pre tabIndex={0} className="max-h-96 overflow-auto rounded-md border border-line p-3 font-mono text-xs whitespace-pre-wrap text-ink-2">{text.content}</pre>}
    </li>
  );
}

export function WorkMapContext({ projectId, taskId, linked }: Scope & { linked: boolean }) {
  const id = useId();
  const { versions, failed, reload } = useWorkMapContext(projectId, taskId);
  if (!linked && !versions?.length && !failed) return null;
  return (
    <section aria-labelledby={id} className="space-y-3 rounded-xl border border-line bg-raised p-5">
      <h2 id={id} className="text-[15px] font-semibold">{CONTEXT_TITLE}</h2>
      {!versions && !failed && <p role="status" className="text-sm text-ink-2">{CONTEXT_LOADING}</p>}
      {failed && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">{CONTEXT_FAILED}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>{RETRY}</Button>
        </div>
      )}
      {versions && !versions.length && <p className="text-sm text-ink-3">{CONTEXT_EMPTY}</p>}
      <ul className="space-y-3">{versions?.map((version) => <Version key={version.contextId} projectId={projectId} taskId={taskId} version={version} />)}</ul>
    </section>
  );
}
