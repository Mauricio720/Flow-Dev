import type { PublicationBlockReason } from "./publicationRules";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { IssueReference, PublicationRecord } from "../../database/dao/publicationDao";
import type { IntegrationView } from "../../database/dao/reviewCycleDao";

export type PublicationWorktree = { removable: boolean; removeBlockReason: string | null; removedAt: string | null; removedBy: string | null };
export type PublicationView = { id: string; state: PublicationRecord["state"]; branch: string; baseBranch: string; reference: IssueReference; choice: AgentChoice; sessionId: string | null; prUrl: string | null; reason: string | null; commits: string[]; leftOut: string[]; startedAt: string; finishedAt: string | null };
export type PublicationBaseCheckView = IntegrationView & { moment: "publication" | "opened"; blocking: boolean };
export type PublicationStage = { available: boolean; blockReason: PublicationBlockReason | null; mapPendingTargets: number; defaults: { branch: string; baseBranch: string; createsBranchFrom: string | null; reference: IssueReference; choice: AgentChoice }; latest: PublicationView | null; lastOpenedUrl: string | null; worktree: PublicationWorktree | null; baseCheck: PublicationBaseCheckView | null };
