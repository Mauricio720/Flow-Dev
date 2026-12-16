import type { RouterOutputs } from "@flow-dev/api";

export type AccountUsageLimits = RouterOutputs["agentAccounts"]["limits"];
export type WorkAccountLimits = RouterOutputs["tasks"]["workAccounts"]["limits"];
export type UsageLimitsState = WorkAccountLimits["claude"];
export type ReadUsageLimits = Extract<UsageLimitsState, { state: "read" }>;
export type UsageLimitsView = ReadUsageLimits["limits"];
type AvailableUsageLimits = Extract<UsageLimitsView, { available: true }>;
export type UsageWindow = AvailableUsageLimits["windows"][number];
export type ExtraUsage = NonNullable<AvailableUsageLimits["extra"]>;
