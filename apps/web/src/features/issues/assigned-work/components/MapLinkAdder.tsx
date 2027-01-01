"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MapTargetPicker } from "../../map-targets/MapTargetPicker";
import { CANCEL } from "../../map-targets/targetCopy";
import { useProjectMap } from "../../map-targets/useProjectMap";
import type { WorkMapLinksState } from "../hooks/useWorkMapLinks";
import { LINK_ACTION } from "../mapLinksCopy";

type Props = { projectId: string; issueTitle: string; links: WorkMapLinksState };

function AdderPicker({ projectId, issueTitle, links, onClose }: Props & { onClose: () => void }) {
  const projectMap = useProjectMap(projectId);
  return (
    <div className="space-y-2">
      <MapTargetPicker projectMap={projectMap} chosen={links.data?.items ?? []} defaultIntent={issueTitle} busy={links.busy} onAdd={(target) => { void links.add(target); onClose(); }} />
      <Button type="button" variant="ghost" size="sm" onClick={onClose}>{CANCEL}</Button>
    </div>
  );
}

export function MapLinkAdder(props: Props) {
  const [open, setOpen] = useState(false);
  if (open) return <AdderPicker {...props} onClose={() => setOpen(false)} />;
  return <Button type="button" variant="secondary" size="sm" disabled={props.links.busy} onClick={() => setOpen(true)}>{LINK_ACTION}</Button>;
}
