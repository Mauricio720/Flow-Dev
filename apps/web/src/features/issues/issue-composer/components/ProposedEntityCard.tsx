"use client";

import { Button } from "@/components/ui/button";
import { ENTITY_TYPE_LABELS } from "@/features/application-map/flowLabels";
import type { MapView } from "@/features/application-map/mapContract";
import { itemPath } from "../../map-targets/itemPath";
import { useEntityProposal, type EntityProposalInput } from "../hooks/useEntityProposal";

const TITLE = "Nova parte proposta";
const ACCEPT = "Aceitar";
const REFUSE = "Recusar";
const ACCEPT_NOTE = "Aceitar grava a parte no mapa como Planejado e a torna um alvo desta issue.";
const SAVE_FIRST_NOTE = "Salve o draft antes de aceitar a nova parte.";
const REFINEMENT_NOTE = "Aplique ou descarte a proposta de refinamento antes de decidir sobre a nova parte.";

type Props = EntityProposalInput & { map: MapView | null; refinementPending: boolean };

function gateNote(dirty: boolean, refinementPending: boolean) {
  if (refinementPending) return REFINEMENT_NOTE;
  return dirty ? SAVE_FIRST_NOTE : ACCEPT_NOTE;
}

function ProposalDetails({ proposal, map }: Pick<Props, "proposal" | "map">) {
  const facts = [ENTITY_TYPE_LABELS[proposal.type], map ? itemPath(map, proposal.parentId) : null, proposal.technology];
  return (
    <>
      <p className="text-sm font-semibold [overflow-wrap:anywhere]">{proposal.name}</p>
      <p className="text-xs text-ink-3">{facts.filter(Boolean).join(" · ")}</p>
      {proposal.responsibility && <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{proposal.responsibility}</p>}
      <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{proposal.intent}</p>
    </>
  );
}

export function ProposedEntityCard({ map, refinementPending, ...input }: Props) {
  const { accept, refuse, busy, failure } = useEntityProposal(input);
  const dirty = input.editor.dirty;
  return (
    <section aria-label={`${TITLE}: ${input.proposal.name}`} className="space-y-1.5 rounded-md border border-dashed border-project/50 bg-project-wash/40 px-3 py-2.5">
      <p className="text-xs font-medium text-project-ink">{TITLE}</p>
      <ProposalDetails proposal={input.proposal} map={map} />
      <p className="text-xs text-ink-3">{gateNote(dirty, refinementPending)}</p>
      {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="button" size="sm" disabled={busy || dirty || refinementPending} onClick={() => void accept()}>{ACCEPT}</Button>
        <Button type="button" size="sm" variant="secondary" disabled={busy || refinementPending} onClick={refuse}>{REFUSE}</Button>
      </div>
    </section>
  );
}
