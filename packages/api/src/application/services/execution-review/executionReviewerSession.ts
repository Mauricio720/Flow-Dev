import { createHash } from "node:crypto";
import type { ExecutionReviewRecord } from "../../database/dao/executionReviewDao";
import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import { DEFAULT_SESSION_CHOICE } from "../../terminal/sessionAgentCatalog";
import { isActiveSession } from "../../terminal/terminalSessionStatus";
import { messageDerivedKey } from "../terminal/routeSwitchDiscardKey";
import type { ExecutionReviewDeps } from "./executionReviewStepTypes";

const REVIEWER_KEY_NAMESPACE = createHash("sha1").update("flow-dev:execution-review:reviewer-session").digest().subarray(0, 16);
const ROUND_HEX_WIDTH = 8;
const HEX_RADIX = 16;
const ENDED_STATUS = "ended";

export type ReviewerOpening = { review: ExecutionReviewRecord; session: TerminalSessionRecord; prompt: string };

export function isLiveSession(session: TerminalSessionRecord | null): session is TerminalSessionRecord {
  return session !== null && isActiveSession(session.status) && session.endRequestedAt === null;
}

export function reviewerRequestKey(review: ExecutionReviewRecord): string {
  const round = review.round.toString(HEX_RADIX).padStart(ROUND_HEX_WIDTH, "0");
  const previousSession = review.reviewerSessionId?.replaceAll("-", "") ?? "";
  return messageDerivedKey(REVIEWER_KEY_NAMESPACE, `${review.id.replaceAll("-", "")}${round}${previousSession}`);
}

export function reviewerSessionEnded(review: ExecutionReviewRecord, session: TerminalSessionRecord | null): boolean {
  if (review.reviewer.mode !== "other") return false;
  return session === null || session.status === ENDED_STATUS;
}

export class ExecutionReviewerSession {
  constructor(private readonly deps: ExecutionReviewDeps) {}

  async target(review: ExecutionReviewRecord): Promise<TerminalSessionRecord | null> {
    const sessionId = review.reviewer.mode === "same" ? review.executionSessionId : review.reviewerSessionId;
    return sessionId ? this.deps.sessions.findById(sessionId) : null;
  }

  async open({ review, session, prompt }: ReviewerOpening): Promise<string | null> {
    const reviewer = review.reviewer;
    if (reviewer.mode !== "other") return null;
    const requestKey = reviewerRequestKey(review);
    const existing = await this.deps.sessions.findByRequestKey(session.userId, requestKey);
    const choice = { agent: reviewer.agent as "claude" | "codex", model: reviewer.model, effort: reviewer.effort ?? DEFAULT_SESSION_CHOICE.effort };
    const sessionId = existing?.id ?? (await this.deps.launcher.launch({ actorId: session.userId, taskId: review.taskId, projectId: session.projectId, requestKey, purpose: "execution_review", choice, prompt })).session.id;
    await this.deps.reviews.setReviewerSession(review.id, sessionId);
    return sessionId;
  }
}
