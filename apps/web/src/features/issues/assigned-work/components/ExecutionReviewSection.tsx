"use client";

import { useExecutionReview } from "../hooks/useExecutionReview";
import { useExecutionReviewDecision } from "../hooks/useExecutionReviewDecision";
import type { TerminalScope } from "../terminalContract";
import { ExecutionReviewCard } from "./ExecutionReviewCard";

type Props = { scope: TerminalScope; sessionId: string; enabled: boolean; refreshKey?: string };

export function ExecutionReviewSection({ scope, sessionId, enabled, refreshKey }: Props) {
  const review = useExecutionReview(scope, enabled, refreshKey);
  const decision = useExecutionReviewDecision(scope, sessionId, review.read);
  if (!review.view || review.view.sessionId !== sessionId) return null;
  return <ExecutionReviewCard scope={scope} view={review.view} decision={decision} />;
}
