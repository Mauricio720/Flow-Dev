import type { PublicationStageView, PublicationView, PublicationWorktree } from "@/features/issues/assigned-work/publicationContract";
import { OPUS_MAX } from "./terminal";

export const PUBLICATION_ID = "00000000-0000-4000-8000-0000000000a1";
export const PUBLISH_SESSION_ID = "00000000-0000-4000-8000-0000000000a2";
export const PR_URL = "https://github.com/acme/app/pull/57";
export const PREVIOUS_PR_URL = "https://github.com/acme/app/pull/51";

export function publicationOf(patch: Partial<PublicationView> = {}): PublicationView {
  return { id: PUBLICATION_ID, state: "publishing", branch: "flow/issue-42", baseBranch: "development", reference: "closes", choice: OPUS_MAX, sessionId: PUBLISH_SESSION_ID, prUrl: null, reason: null, commits: [], leftOut: [], startedAt: "2026-11-28T10:00:00.000Z", finishedAt: null, ...patch };
}

export function worktreeOf(patch: Partial<PublicationWorktree> = {}): PublicationWorktree {
  return { removable: true, removeBlockReason: null, removedAt: null, removedBy: null, ...patch };
}

export function stageOf(patch: Partial<PublicationStageView> = {}): PublicationStageView {
  const defaults = { branch: "flow/issue-42", baseBranch: "development", createsBranchFrom: null, reference: "closes" as const, choice: OPUS_MAX };
  return { available: true, blockReason: null, mapPendingTargets: 0, defaults, latest: null, lastOpenedUrl: null, worktree: worktreeOf(), baseCheck: null, ...patch };
}

export function baseCheckOf(patch: Partial<NonNullable<PublicationStageView["baseCheck"]>> = {}): NonNullable<PublicationStageView["baseCheck"]> {
  return { id: "00000000-0000-4000-8000-0000000000a3", moment: "publication", baseBranch: "development", baseSha: "a1b2c3d4e5f60718293a4b5c6d7e8f9001122334", result: "conflict", files: [{ path: "src/a.ts", decision: null, reason: null }], extraFiles: [], pullRequests: [], failure: null, at: "2026-12-29T10:00:00.000Z", blocking: true, ...patch };
}

export const openedOf = (patch: Partial<PublicationView> = {}) => publicationOf({ state: "opened", prUrl: PR_URL, finishedAt: "2026-11-28T10:05:00.000Z", ...patch });
export const blockedOf = (patch: Partial<PublicationView> = {}) => publicationOf({ state: "blocked", reason: "gh auth status falhou; rode gh auth login", finishedAt: "2026-11-28T10:05:00.000Z", ...patch });
