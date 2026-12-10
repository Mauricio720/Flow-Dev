import type { RouterInputs, RouterOutputs } from "@flow-dev/api";

export type ManualTestView = NonNullable<RouterOutputs["manualTest"]["get"]>;
export type ManualTestReady = NonNullable<ManualTestView["ready"]>;
export type ManualTestPrepare = NonNullable<ManualTestReady["prepare"]>;
export type ManualTestOpened = RouterOutputs["manualTest"]["open"];
export type ManualTestScope = RouterInputs["manualTest"]["get"];
