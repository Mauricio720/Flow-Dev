"use client";

import { useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import type { MapReconciliationState } from "../hooks/useMapReconciliation";
import type { MapProposal, MapTarget } from "../mapReconciliationClient";
import { MAP_ACCEPT, MAP_REASON_LABEL, MAP_REASON_REQUIRED, MAP_REJECT, MAP_SAVE_REASON, MAP_UNCHANGED } from "../mapReconciliationCopy";
import { MapReasonForm } from "./MapReasonForm";
import { MapRemovalConfirm } from "./MapRemovalConfirm";

const REASON_LIMIT = 500;

type Props = { target: MapTarget; proposal: MapProposal; map: MapReconciliationState };
type Panel = "reject" | "unchanged" | "removal" | null;

function useProposalDecision({ target, proposal, map }: Props, accept: RefObject<HTMLButtonElement | null>) {
  const [panel, setPanel] = useState<Panel>(null);
  const [listChanged, setListChanged] = useState(false);
  const identity = { linkId: target.linkId, version: proposal.version };
  async function confirmRemoval() {
    const saved = await map.decide({ ...identity, decision: "accepted", listHash: proposal.removal!.listHash });
    setListChanged(!saved);
    if (saved) setPanel(null);
  }
  function cancel() {
    setPanel(null);
    requestAnimationFrame(() => accept.current?.focus());
  }
  const onAccept = () => (proposal.removal ? setPanel("removal") : void map.decide({ ...identity, decision: "accepted" }));
  const explain = async (reason: string) => {
    if (await map.decide({ ...identity, decision: panel === "reject" ? "rejected" : "unchanged", reason })) setPanel(null);
  };
  return { panel, setPanel, listChanged, confirmRemoval, cancel, onAccept, explain };
}

export function MapProposalDecision(props: Props) {
  const { proposal, map, target } = props;
  const accept = useRef<HTMLButtonElement>(null);
  const state = useProposalDecision(props, accept);
  const manual = proposal.outcome === null;
  return (
    <div role="group" aria-label={`Decisão sobre ${target.name}`} className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {!manual && <Button ref={accept} type="button" size="sm" variant="outline" disabled={map.busy} aria-pressed={proposal.decision === "accepted"} onClick={state.onAccept}>{MAP_ACCEPT}</Button>}
        {!manual && <Button type="button" size="sm" variant="outline" disabled={map.busy} aria-pressed={proposal.decision === "rejected"} onClick={() => state.setPanel("reject")}>{MAP_REJECT}</Button>}
        {manual && <Button type="button" size="sm" variant="outline" disabled={map.busy} aria-pressed={proposal.decision === "unchanged"} onClick={() => state.setPanel("unchanged")}>{MAP_UNCHANGED}</Button>}
      </div>
      {(state.panel === "reject" || state.panel === "unchanged") && <MapReasonForm key={state.panel} label={MAP_REASON_LABEL} submit={MAP_SAVE_REASON} invalid={MAP_REASON_REQUIRED} limit={REASON_LIMIT} busy={map.busy} onSubmit={(reason) => void state.explain(reason)} onCancel={() => state.setPanel(null)} />}
      {state.panel === "removal" && proposal.removal && <MapRemovalConfirm removal={proposal.removal} changed={state.listChanged} busy={map.busy} onConfirm={() => void state.confirmRemoval()} onCancel={state.cancel} />}
    </div>
  );
}
