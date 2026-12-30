import type { RouterInputs, RouterOutputs } from "@flow-dev/api";

export type RegressionGetView = RouterOutputs["tasks"]["regression"]["get"];
export type RegressionCycleView = NonNullable<RegressionGetView["cycle"]>;
export type RegressionRoundView = RegressionCycleView["rounds"][number];
export type RegressionState = RegressionCycleView["state"];
export type IntegrationView = NonNullable<RegressionCycleView["integration"]>;
export type RegressionContentView = RouterOutputs["tasks"]["regression"]["content"];
export type RegressionCounts = NonNullable<RegressionContentView["counts"]>;
export type RegressionStartInput = RouterInputs["tasks"]["regression"]["start"];
export type RegressionRequestInput = RouterInputs["tasks"]["regression"]["request"];
export type RegressionStartBody = Omit<RegressionStartInput, "projectId" | "taskId">;
export type RegressionRequestBody = Omit<RegressionRequestInput, "projectId" | "taskId">;
export type RegressionAction = RegressionRequestInput["action"];
