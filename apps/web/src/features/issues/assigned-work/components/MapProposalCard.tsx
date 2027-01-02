import { useId } from "react";
import type { MapOperation } from "../../map-targets/targetModel";
import type { MapReconciliationState } from "../hooks/useMapReconciliation";
import type { MapProposal, MapTarget } from "../mapReconciliationClient";
import { MAP_ADJUST_FAILED, MAP_DECISION_LABELS, MAP_NO_PROPOSAL, MAP_OPERATION_LABELS, MAP_OUTCOME_LABELS, MAP_TARGET_PREPARING, decidedByText } from "../mapReconciliationCopy";
import { MapProposalAdjust } from "./MapProposalAdjust";
import { MapProposalChanges } from "./MapProposalChanges";
import { MapProposalDecision } from "./MapProposalDecision";

type Props = { target: MapTarget; map: MapReconciliationState; editable: boolean };

function Decided({ proposal }: { proposal: MapProposal }) {
  const decision = proposal.decision as keyof typeof MAP_DECISION_LABELS | null;
  if (!decision) return null;
  return (
    <p className="text-sm break-words text-ink">
      {MAP_DECISION_LABELS[decision]}{decidedByText(proposal.decidedByName)}
      {proposal.decisionReason && <span className="block text-ink-2">{proposal.decisionReason}</span>}
    </p>
  );
}

function ProposalBody({ proposal, names }: { proposal: MapProposal; names: Record<string, string> }) {
  if (!proposal.outcome) return <p className="text-sm text-ink-2">{MAP_NO_PROPOSAL}</p>;
  return (
    <>
      <p className="text-sm font-medium text-ink">{MAP_OUTCOME_LABELS[proposal.outcome]}</p>
      {proposal.explanation && <p className="text-sm break-words whitespace-pre-wrap text-ink-2">{proposal.explanation}</p>}
      <MapProposalChanges names={names} changes={proposal.changes} />
    </>
  );
}

export function MapProposalCard({ target, map, editable }: Props) {
  const id = useId();
  const { proposal, preparing } = target;
  const acting = editable && !preparing && proposal && !proposal.settled;
  return (
    <li aria-labelledby={id} className="space-y-2 rounded-xl border border-line bg-raised p-4">
      <h3 id={id} className="text-[15px] font-semibold break-words text-ink">{target.name} <span className="text-xs font-normal text-ink-3">{MAP_OPERATION_LABELS[target.operation as MapOperation]}</span></h3>
      {preparing && <p className="text-sm text-ink-2">{MAP_TARGET_PREPARING}</p>}
      {!preparing && target.failure && <p className="text-sm break-words text-state-attention-ink">{MAP_ADJUST_FAILED}: {target.failure}</p>}
      {!preparing && proposal && <ProposalBody proposal={proposal} names={map.data!.names} />}
      {!preparing && proposal && <Decided proposal={proposal} />}
      {acting && <MapProposalDecision key={proposal.version} target={target} proposal={proposal} map={map} />}
      {acting && proposal.outcome && <MapProposalAdjust target={target} map={map} />}
    </li>
  );
}
