import type { ReviewCycleView, ReviewState } from "./reviewContract";
import { REVIEW_APPLYING } from "./reviewCopy";
import { reviewHeadline, reviewNeedsAnswer } from "./reviewModel";
import { awaitingSessionBar } from "./stageBarCopy";

export type ReviewBarAction = "start" | "accept_caveats" | "accept_review" | "fix" | "retry" | "end" | "stop" | "view_terminal";
export type ReviewBarModel = { headline: string; primary: ReviewBarAction | null; secondary: ReviewBarAction[] };
export type ReviewBarInput = { cycle: ReviewCycleView | null; reader: boolean };

const TERMINAL: ReviewBarAction = "view_terminal";
const ACTIVE_STATES: readonly ReviewState[] = ["reviewing", "executing"];
const toolbar = (headline: string, primary: ReviewBarAction | null, secondary: ReviewBarAction[]): ReviewBarModel => ({ headline, primary, secondary });

function actionsOf(cycle: ReviewCycleView): Pick<ReviewBarModel, "primary" | "secondary"> {
  if (ACTIVE_STATES.includes(cycle.state)) return { primary: null, secondary: ["stop", TERMINAL] };
  if (cycle.state === "caveats") return { primary: "accept_caveats", secondary: ["fix", TERMINAL] };
  if (cycle.state === "approved") return { primary: "accept_review", secondary: ["start", TERMINAL] };
  if (cycle.state === "failed") return { primary: "retry", secondary: ["end", TERMINAL] };
  return { primary: "start", secondary: [TERMINAL] };
}

function operatorBar(cycle: ReviewCycleView): ReviewBarModel {
  const { primary, secondary } = actionsOf(cycle);
  const waiting = ACTIVE_STATES.includes(cycle.state) && reviewNeedsAnswer(cycle);
  if (!waiting) return toolbar(reviewHeadline(cycle, false), primary, secondary);
  return toolbar(awaitingSessionBar(false).headline, TERMINAL, secondary.filter((action) => action !== TERMINAL));
}

export function reviewBar({ cycle, reader }: ReviewBarInput): ReviewBarModel {
  if (cycle === null) return toolbar(reviewHeadline(null, reader), reader ? null : "start", []);
  if (reader) return toolbar(reviewHeadline(cycle, true), null, [TERMINAL]);
  if (cycle.pendingAction) return toolbar(REVIEW_APPLYING, null, []);
  return operatorBar(cycle);
}
