import type { ReviewAction } from "./reviewContract";
import type { ReviewBarAction } from "./reviewBarModel";
import { ACCEPT_CAVEATS_LABEL, ACCEPT_REVIEW_LABEL, END_REVIEW_LABEL, REQUEST_FIX_LABEL, RETRY_REVIEW_LABEL, STOP_REVIEW_LABEL } from "./reviewCopy";

export type RequestedBarAction = Exclude<ReviewBarAction, "start" | "view_terminal">;

export const REVIEW_BAR_LABEL: Record<RequestedBarAction, string> = {
  accept_caveats: ACCEPT_CAVEATS_LABEL,
  accept_review: ACCEPT_REVIEW_LABEL,
  fix: REQUEST_FIX_LABEL,
  retry: RETRY_REVIEW_LABEL,
  end: END_REVIEW_LABEL,
  stop: STOP_REVIEW_LABEL,
};

export const REVIEW_REQUEST_OF: Record<RequestedBarAction, ReviewAction> = {
  accept_caveats: "accept",
  accept_review: "accept",
  fix: "fix",
  retry: "retry",
  end: "stop",
  stop: "stop",
};
