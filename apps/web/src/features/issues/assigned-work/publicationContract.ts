import type { RouterInputs, RouterOutputs } from "@flow-dev/api";

export type PublicationStageView = RouterOutputs["tasks"]["publication"]["get"];
export type ExecutionTimeView = RouterOutputs["tasks"]["publication"]["time"];
export type PublicationView = NonNullable<PublicationStageView["latest"]>;
export type BaseCheckView = NonNullable<PublicationStageView["baseCheck"]>;
export type PublicationState = PublicationView["state"];
export type PublicationBlockReason = NonNullable<PublicationStageView["blockReason"]>;
export type PublicationWorktree = NonNullable<PublicationStageView["worktree"]>;
export type PublicationReference = PublicationView["reference"];
export type PublicationStartBody = Omit<RouterInputs["tasks"]["publication"]["start"], "projectId" | "taskId">;
export type WorktreeRemoved = RouterOutputs["tasks"]["worktree"]["remove"];
