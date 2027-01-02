"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useEntityGuides, type EntityGuide } from "../../hooks/useEntityGuides";
import { RETRY } from "../../mapCopy";
import { GuidePicker } from "./GuidePicker";
import { CLOSE_PICKER, GUIDES_EMPTY, GUIDES_FAILED, GUIDES_LOADING, GUIDES_TITLE, GUIDE_KIND_LABELS, LINK_GUIDE, UNKNOWN_AUTHOR, UNLINK_GUIDE } from "./inspectorCopy";

type EntryProps = { guide: EntityGuide; canEdit: boolean; busy: boolean; onRemove: () => void };

function GuideEntry({ guide, canEdit, busy, onRemove }: EntryProps) {
  return (
    <li className="space-y-0.5 border-t border-line py-2">
      <p className="text-sm font-medium break-words text-ink"><span className="text-xs text-ink-3">{GUIDE_KIND_LABELS[guide.kind]}</span> {guide.name}</p>
      <p className="font-mono text-xs break-all text-ink-2">{guide.path}</p>
      <p className="text-xs text-ink-3">{guide.createdByName ?? UNKNOWN_AUTHOR} · <time dateTime={String(guide.createdAt)}>{new Date(guide.createdAt).toLocaleDateString("pt-BR")}</time></p>
      {canEdit && <Button type="button" variant="outline" size="sm" disabled={busy} aria-label={`${UNLINK_GUIDE} ${guide.name}`} onClick={onRemove}>{UNLINK_GUIDE}</Button>}
    </li>
  );
}

function GuideEditor({ projectId, guides }: { projectId: string; guides: ReturnType<typeof useEntityGuides> }) {
  const [picking, setPicking] = useState(false);
  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" size="sm" aria-expanded={picking} onClick={() => setPicking((known) => !known)}>{picking ? CLOSE_PICKER : LINK_GUIDE}</Button>
      {picking && <GuidePicker projectId={projectId} linked={guides.data?.items ?? []} busy={guides.busy} onPick={(option) => void guides.add(option)} />}
    </div>
  );
}

export function EntityGuides({ projectId, entityId }: { projectId: string; entityId: string }) {
  const guides = useEntityGuides(projectId, entityId);
  const { data, failed, notice } = guides;
  return (
    <section aria-label={GUIDES_TITLE} className="space-y-1">
      <h3 className="text-xs text-ink-3">{GUIDES_TITLE}</h3>
      {!data && !failed && <p role="status" className="text-sm text-ink-2">{GUIDES_LOADING}</p>}
      {failed && (
        <div role="alert" className="space-y-1">
          <p className="text-sm text-state-error-ink">{GUIDES_FAILED}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void guides.reload()}>{RETRY}</Button>
        </div>
      )}
      {data && !data.items.length && <p className="text-sm text-ink-2">{GUIDES_EMPTY}</p>}
      <ul>{data?.items.map((guide) => <GuideEntry key={guide.id} guide={guide} canEdit={data.canEdit} busy={guides.busy} onRemove={() => void guides.remove(guide)} />)}</ul>
      <p role="status" className="text-xs text-ink-2">{notice && !notice.failed ? notice.text : ""}</p>
      {notice?.failed && <p role="alert" className="text-sm text-state-error-ink">{notice.text}</p>}
      {data?.canEdit && <GuideEditor projectId={projectId} guides={guides} />}
    </section>
  );
}
