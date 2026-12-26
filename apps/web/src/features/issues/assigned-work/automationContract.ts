import type { RouterInputs, RouterOutputs } from "@flow-dev/api";

export type AutomationData = RouterOutputs["tasks"]["automation"]["get"];
export type AutomationView = NonNullable<AutomationData["automation"]>;
export type AutomationConfig = AutomationData["defaults"];
export type AutomationRoute = AutomationData["route"];
export type AutomationStage = AutomationView["stage"];
export type AutomationEventView = AutomationView["events"][number];
export type AutomationStartBody = Omit<RouterInputs["tasks"]["automation"]["start"], "projectId" | "taskId">;
export type AutomationCriteria = NonNullable<AutomationStartBody["criteria"]>;
export type AutomationOutcome = { kind: "done" } | { kind: "failed"; message: string; field: string | null; type: string | null };
