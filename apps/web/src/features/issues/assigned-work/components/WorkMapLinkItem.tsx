"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ENTITY_STATE_LABELS } from "@/features/application-map/flowLabels";
import type { EntityState } from "@/features/application-map/mapContract";
import { projectMapItemPath } from "@/lib/navigation/projectRoutes";
import { MapTargetRow } from "../../map-targets/MapTargetRow";
import { CANCEL, REMOVE_TARGET } from "../../map-targets/targetCopy";
import type { MapOperation } from "../../map-targets/targetModel";
import type { WorkMapLink, WorkMapLinksState } from "../hooks/useWorkMapLinks";
import { CHANGE_LINK, REMOVED_STATE, SAVE_LINK, UNKNOWN_ITEM } from "../mapLinksCopy";
import { WorkMapLinkFacts } from "./WorkMapLinkFacts";

type Props = { projectId: string; link: WorkMapLink; links: WorkMapLinksState };
type Draft = { operation: MapOperation; intent: string };

function stateLabel(link: WorkMapLink) {
  if (link.state === "Removed") return REMOVED_STATE;
  return link.itemState ? ENTITY_STATE_LABELS[link.itemState as EntityState] : null;
}

function ItemTitle({ projectId, link }: Pick<Props, "projectId" | "link">) {
  const name = link.name ?? UNKNOWN_ITEM;
  if (link.state === "Removed" || !link.itemId) return <>{name}</>;
  return <Link href={projectMapItemPath(projectId, link.levelId, link.itemId)} className="text-project-ink hover:underline">{name}</Link>;
}

function LinkActions({ link, links, draft, setDraft }: Omit<Props, "projectId"> & { draft: Draft | null; setDraft: (draft: Draft | null) => void }) {
  const save = () => draft && void links.update(link, draft).then((saved) => saved && setDraft(null));
  if (draft) return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" disabled={links.busy || !draft.intent.trim()} onClick={save}>{SAVE_LINK}</Button>
      <Button type="button" size="sm" variant="ghost" onClick={() => setDraft(null)}>{CANCEL}</Button>
    </div>
  );
  return (
    <div className="flex flex-wrap gap-2">
      {link.state !== "Removed" && <Button type="button" size="sm" variant="secondary" disabled={links.busy} onClick={() => setDraft({ operation: link.operation as MapOperation, intent: link.intent })}>{CHANGE_LINK}</Button>}
      <Button type="button" size="sm" variant="danger-ghost" disabled={links.busy} aria-label={`${REMOVE_TARGET} ${link.name ?? UNKNOWN_ITEM}`} onClick={() => void links.remove(link)}>{REMOVE_TARGET}</Button>
    </div>
  );
}

export function WorkMapLinkItem({ projectId, link, links }: Props) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const shown = draft ?? { operation: link.operation as MapOperation, intent: link.intent };
  return (
    <MapTargetRow target={{ kind: link.kind, name: link.name ?? UNKNOWN_ITEM, type: link.type, ...shown }} title={<ItemTitle projectId={projectId} link={link} />} onChange={draft ? (patch) => setDraft({ ...draft, ...patch }) : undefined}>
      <WorkMapLinkFacts link={link} state={stateLabel(link)} />
      {links.data?.canEdit && <LinkActions link={link} links={links} draft={draft} setDraft={setDraft} />}
    </MapTargetRow>
  );
}
