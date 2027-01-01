import { OPERATION_LABELS, PROPOSAL_LABEL } from "./targetCopy";
import { isProposal, type MapTarget } from "./targetModel";

export function describeTarget(target: MapTarget) {
  const heading = isProposal(target) ? `${PROPOSAL_LABEL} ${target.name}` : `${OPERATION_LABELS[target.operation]} ${target.name}`;
  return `${heading}: ${target.intent}`;
}
