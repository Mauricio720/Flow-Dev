"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { RETRY } from "../../map-targets/targetCopy";
import type { WorkMapLinksState } from "../hooks/useWorkMapLinks";
import { MAP_LINKS_EMPTY, MAP_LINKS_FAILED, MAP_LINKS_LOADING, MAP_LINKS_TITLE, MAP_WITHOUT_ITEMS } from "../mapLinksCopy";
import { MapLinkAdder } from "./MapLinkAdder";
import { WorkMapLinkItem } from "./WorkMapLinkItem";

type Props = { projectId: string; issueTitle: string; links: WorkMapLinksState };

function LinksFailure({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-destructive">{MAP_LINKS_FAILED}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>{RETRY}</Button>
    </div>
  );
}

function LinkList({ projectId, issueTitle, links }: Props) {
  const { data } = links;
  if (!data) return null;
  return (
    <>
      {!data.items.length && <p className="text-sm text-ink-3">{data.mapHasItems ? MAP_LINKS_EMPTY : MAP_WITHOUT_ITEMS}</p>}
      {data.items.length > 0 && <ul className="space-y-2">{data.items.map((link) => <WorkMapLinkItem key={`${link.id}:${link.version}`} projectId={projectId} link={link} links={links} />)}</ul>}
      {data.canEdit && data.mapHasItems && <MapLinkAdder projectId={projectId} issueTitle={issueTitle} links={links} />}
    </>
  );
}

export function WorkMapLinks(props: Props) {
  const id = useId();
  const { data, failed, message, reload } = props.links;
  return (
    <section aria-labelledby={id} className="space-y-3 rounded-xl border border-line bg-raised p-5">
      <h2 id={id} className="text-[15px] font-semibold">{MAP_LINKS_TITLE}</h2>
      {!data && !failed && <p role="status" className="text-sm text-ink-2">{MAP_LINKS_LOADING}</p>}
      {failed && <LinksFailure onRetry={() => void reload()} />}
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      <LinkList {...props} />
    </section>
  );
}
