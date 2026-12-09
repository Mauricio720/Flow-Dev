import type { WorkView } from "../contract";
import { CLAIMED_BY_OTHER_LABEL, CLAIMED_BY_YOU_LABEL, CLAIM_STATE_LABEL, READ_ONLY_LABEL } from "../workCopy";

const BADGE_FRAME = "rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium text-ink-2";

function claimLabel(view: WorkView) {
  if (view.claim.state !== "claimed") return CLAIM_STATE_LABEL[view.claim.state];
  return view.viewerCanOperate ? CLAIMED_BY_YOU_LABEL : CLAIMED_BY_OTHER_LABEL;
}

export function ClaimBadge({ view }: { view: WorkView }) {
  return (
    <span className="flex shrink-0 flex-wrap items-center gap-1.5">
      <span className={BADGE_FRAME}>{claimLabel(view)}</span>
      {view.viewerCanOperate ? null : <span className={BADGE_FRAME}>{READ_ONLY_LABEL}</span>}
    </span>
  );
}
