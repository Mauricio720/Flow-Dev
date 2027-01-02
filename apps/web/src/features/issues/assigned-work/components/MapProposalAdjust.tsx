"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { MapReconciliationState } from "../hooks/useMapReconciliation";
import type { MapTarget } from "../mapReconciliationClient";
import { MAP_ADJUST, MAP_ADJUST_LABEL, MAP_ADJUST_REQUIRED, MAP_ADJUST_SEND } from "../mapReconciliationCopy";
import { MapReasonForm } from "./MapReasonForm";

const REQUEST_LIMIT = 2000;

export function MapProposalAdjust({ target, map }: { target: MapTarget; map: MapReconciliationState }) {
  const [open, setOpen] = useState(false);
  const version = target.proposal!.version;
  async function send(request: string) {
    if (await map.adjust({ linkId: target.linkId, version, request })) setOpen(false);
  }
  const busy = map.busy || map.data?.situation.state === "preparing";
  if (!open) return <Button type="button" size="sm" variant="ghost" disabled={busy} aria-label={`${MAP_ADJUST} de ${target.name}`} onClick={() => setOpen(true)}>{MAP_ADJUST}</Button>;
  return <MapReasonForm label={MAP_ADJUST_LABEL} submit={MAP_ADJUST_SEND} invalid={MAP_ADJUST_REQUIRED} limit={REQUEST_LIMIT} busy={busy} onSubmit={(request) => void send(request)} onCancel={() => setOpen(false)} />;
}
