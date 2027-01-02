import type { PublicationBlockReason, PublicationStageView } from "./publicationContract";
import { BLOCKED_HEADLINE, NOT_PUBLISHED_YET, PUBLISHED_HEADLINE, PUBLISHING_HEADLINE, REMOVED_HEADLINE, blockReasonText, mapPendingText } from "./publicationCopy";
import type { StageTabState } from "./stageTabs";

export type PublicationPhase = "none" | "publishing" | "opened" | "blocked" | "removed";
export type PublicationAction = "publish" | "retry" | "republish" | "remove";

const PHASE_TAB_STATE: Record<PublicationPhase, StageTabState> = { none: "yours", blocked: "yours", publishing: "current", opened: "done", removed: "done" };
const PHASE_HEADLINE: Record<PublicationPhase, string> = { none: NOT_PUBLISHED_YET, publishing: PUBLISHING_HEADLINE, opened: PUBLISHED_HEADLINE, blocked: BLOCKED_HEADLINE, removed: REMOVED_HEADLINE };
const PHASE_ACTIONS: Record<PublicationPhase, PublicationAction[]> = { none: ["publish"], publishing: [], opened: ["republish", "remove"], blocked: ["retry"], removed: [] };
const STAGE_NOT_REACHED_REASONS: readonly PublicationBlockReason[] = ["review_not_approved", "no_issue"];
const EXECUTION_REVIEW_PENDING_REASON = "execution_review_pending";
const ISSUE_NUMBER_PATTERN = /(\d+)$/;
const PULL_NUMBER_PATTERN = /\/pull\/(\d+)$/;

export function publicationPhase(stage: PublicationStageView): PublicationPhase {
  if (stage.worktree?.removedAt) return "removed";
  return stage.latest?.state ?? "none";
}

export function publicationTabState(stage: PublicationStageView): StageTabState | null {
  const phase = publicationPhase(stage);
  if (phase === "none" && stage.blockReason && STAGE_NOT_REACHED_REASONS.includes(stage.blockReason)) return null;
  if (phase === "none" && stage.blockReason === EXECUTION_REVIEW_PENDING_REASON) return "pending";
  return PHASE_TAB_STATE[phase];
}

export const publicationHeadline = (stage: PublicationStageView) => PHASE_HEADLINE[publicationPhase(stage)];
export const isPublishing = (stage: PublicationStageView | null) => stage?.latest?.state === "publishing";

const MAP_WAITING_REASONS: readonly PublicationStageView["blockReason"][] = ["map_preparing", "map_pending", "map_failed"];
export const isAwaitingMap = (stage: PublicationStageView) => MAP_WAITING_REASONS.includes(stage.blockReason);

export function visibleActions(stage: PublicationStageView, reader: boolean): PublicationAction[] {
  if (reader) return [];
  const actions = PHASE_ACTIONS[publicationPhase(stage)];
  return stage.worktree ? actions : actions.filter((action) => action !== "remove");
}

export function publishBlockText(stage: PublicationStageView): string | null {
  if (stage.blockReason === "map_pending") return mapPendingText(stage.mapPendingTargets);
  return stage.blockReason ? blockReasonText(stage.blockReason) : null;
}

export function removeBlockText(stage: PublicationStageView): string | null {
  if (!stage.worktree || stage.worktree.removable) return null;
  return stage.worktree.removeBlockReason;
}

export function issueNumberOf(branch: string) {
  return Number(ISSUE_NUMBER_PATTERN.exec(branch)?.[1] ?? 0);
}

export function pullNumberOf(url: string) {
  return PULL_NUMBER_PATTERN.exec(url)?.[1] ?? url;
}

export function shownPullRequestUrl(stage: PublicationStageView) {
  return stage.latest?.state === "opened" ? stage.latest.prUrl : stage.lastOpenedUrl;
}
