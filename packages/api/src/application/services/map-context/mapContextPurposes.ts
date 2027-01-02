import type { SessionPurposeKind } from "../../terminal/sessionPurposeKind";

const MAP_CONTEXT_PURPOSES: Record<SessionPurposeKind, boolean> = {
  route: true,
  generate_tasks: true,
  plan_item: true,
  review: true,
  review_execute: true,
  publish: false,
  qa: true,
  qa_execute: true,
  manual_test: false,
  execution_review: true,
  regression: true,
  regression_execute: true,
  map_reconciliation: false,
};

export function receivesMapContext(purpose: SessionPurposeKind) {
  return MAP_CONTEXT_PURPOSES[purpose] === true;
}
