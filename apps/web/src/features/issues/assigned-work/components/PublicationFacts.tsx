import { agentChoiceLabel } from "../agentChoiceCopy";
import type { PublicationStageView } from "../publicationContract";
import { BASE_FIELD_LABEL, BRANCH_LABEL, referenceText } from "../publicationCopy";
import { issueNumberOf } from "../publicationModel";

type Props = { stage: PublicationStageView };

export function PublicationFacts({ stage }: Props) {
  const source = stage.latest ?? stage.defaults;
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-2">
      <div className="flex gap-1.5"><dt>{BRANCH_LABEL}:</dt><dd className="font-mono text-ink">{source.branch}</dd></div>
      <div className="flex gap-1.5"><dt>{BASE_FIELD_LABEL}:</dt><dd className="font-mono text-ink">{source.baseBranch}</dd></div>
      <div><dd>{referenceText(source.reference, issueNumberOf(source.branch))}</dd></div>
      <div><dd>{agentChoiceLabel(source.choice)}</dd></div>
    </dl>
  );
}
