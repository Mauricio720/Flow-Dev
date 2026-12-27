import type { GuideItemView } from "./skillHumanContract";

export const GUIDE_STATE_TONE: Record<GuideItemView["state"], string> = {
  none: "bg-ink/5 text-ink-2",
  generating: "bg-project-wash text-project-ink",
  ready: "bg-state-ok-wash text-state-ok-ink",
  outdated: "bg-state-attention-wash text-state-attention-ink",
  failed: "bg-state-error-wash text-state-error-ink",
};
