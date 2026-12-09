import type { PublicationStageView } from "./publicationContract";
import { removedByText } from "./publicationCopy";
import { publicationHeadline, publicationPhase, publishBlockText, removeBlockText, shownPullRequestUrl, visibleActions } from "./publicationModel";

export type PublicationBarAction = "publish" | "retry" | "republish" | "remove" | "open_conversation" | "pull_request";
export type PublicationBarModel = {
  headline: string;
  detail?: string;
  primary: PublicationBarAction | null;
  primaryDisabledReason?: string;
  secondary: PublicationBarAction[];
  removeDisabledReason?: string;
  pullRequestUrl: string | null;
  sessionId: string | null;
};
export type PublicationBarInput = { stage: PublicationStageView; reader: boolean };

const START_ACTIONS: readonly PublicationBarAction[] = ["publish", "retry", "republish"];

function detailOf(stage: PublicationStageView): string | undefined {
  const { latest, worktree } = stage;
  if (worktree?.removedAt) return removedByText(worktree.removedBy, worktree.removedAt);
  return latest?.state === "blocked" ? latest.reason ?? undefined : undefined;
}

function secondaryOf(stage: PublicationStageView, actions: PublicationBarAction[]): PublicationBarAction[] {
  const phase = publicationPhase(stage);
  if (phase === "publishing") return stage.latest?.sessionId ? ["open_conversation"] : [];
  if (phase === "removed") return shownPullRequestUrl(stage) ? ["pull_request"] : [];
  return actions.filter((action) => !START_ACTIONS.includes(action));
}

export function publicationBar({ stage, reader }: PublicationBarInput): PublicationBarModel {
  const actions = visibleActions(stage, reader);
  const primary = actions.find((action) => START_ACTIONS.includes(action)) ?? null;
  const blocked = primary ? publishBlockText(stage) : null;
  const secondary = secondaryOf(stage, actions);
  const removeBlocked = actions.includes("remove") ? removeBlockText(stage) : null;
  const common = { headline: publicationHeadline(stage), detail: detailOf(stage), primary, secondary, pullRequestUrl: shownPullRequestUrl(stage) ?? null, sessionId: stage.latest?.sessionId ?? null };
  return { ...common, primaryDisabledReason: blocked ?? undefined, removeDisabledReason: removeBlocked ?? undefined };
}
