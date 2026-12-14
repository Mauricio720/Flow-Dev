import type { RouterInputs, RouterOutputs } from "@flow-dev/api";

export type ReviewGetView = RouterOutputs["tasks"]["review"]["get"];
export type ReviewCycleView = NonNullable<ReviewGetView["cycle"]>;
export type ReviewRoundView = ReviewCycleView["rounds"][number];
export type ReviewStep = ReviewCycleView["step"];
export type ReviewState = ReviewCycleView["state"];
export type ReviewAction = NonNullable<ReviewCycleView["pendingAction"]>;
export type ReviewStartInput = RouterInputs["tasks"]["review"]["start"];
export type ReviewRequestInput = RouterInputs["tasks"]["review"]["request"];
export type ReviewStartBody = Omit<ReviewStartInput, "projectId" | "taskId">;
export type ReviewRequestBody = Omit<ReviewRequestInput, "projectId" | "taskId">;
export type FixChoices = ReviewGetView["defaults"]["fixes"];
export type FixType = FixChoices["byType"][number]["type"];
export type ReviewBatchView = ReviewRoundView["batches"][number];
export type ReviewStepBatch = NonNullable<ReviewStep["batch"]>;

export const FIX_TYPES = ["frontend", "backend", "docs", "test", "infra", "refactor", "chore", "bugfix"] as const satisfies readonly FixType[];
export type ReviewContentInput = RouterInputs["tasks"]["review"]["content"];
export type ReviewContentView = RouterOutputs["tasks"]["review"]["content"];
export type ReviewFindingView = ReviewContentView["summary"]["findings"][number];
export type ReviewFindingSeverity = ReviewFindingView["severity"];
export type ReviewPendingKind = NonNullable<ReviewContentView["summary"]["pending"]>["kind"];
