import type { RouterInputs, RouterOutputs } from "@flow-dev/api";

export type QaGetView = RouterOutputs["tasks"]["qa"]["get"];
export type QaCycleView = NonNullable<QaGetView["cycle"]>;
export type QaRoundView = QaCycleView["rounds"][number];
export type QaState = QaCycleView["state"];
export type QaStepRole = QaCycleView["stepRole"];
export type QaContentView = RouterOutputs["tasks"]["qa"]["content"];
export type QaImageView = QaContentView["images"][number];
export type QaImageFailure = NonNullable<QaImageView["failure"]>;
export type QaPlanView = RouterOutputs["tasks"]["qa"]["plan"];
export type QaPlanDocument = QaPlanView["documents"][number];
export type QaStartInput = RouterInputs["tasks"]["qa"]["start"];
export type QaRequestInput = RouterInputs["tasks"]["qa"]["request"];
export type QaStartBody = Omit<QaStartInput, "projectId" | "taskId">;
export type QaRequestBody = Omit<QaRequestInput, "projectId" | "taskId">;
export type QaAction = QaRequestInput["action"];
export type QaGateReason = NonNullable<QaGetView["gate"]["reason"]>;
