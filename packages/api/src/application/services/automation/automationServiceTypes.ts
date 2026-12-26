import type { AutomationDao } from "../../database/dao/automationDao";
import type { AutomationConfigChecks } from "./automationConfigChecks";
import type { AutomationReadinessReader } from "./automationReadiness";
import type { AutomationSituationReader } from "./automationSituation";
import type { AutomationLogEntry } from "./automationLog";
import type { AutomationConfig } from "./automationTypes";

export type AutomationActor = { projectId: string; taskId: string; actorId: string };
export type AutomationServiceDeps = { automations: AutomationDao; situations: Pick<AutomationSituationReader, "read">; readiness: Pick<AutomationReadinessReader, "read">; checks: Pick<AutomationConfigChecks, "validate">; authorization: { requireOperate(input: AutomationActor, options?: { action?: string }): Promise<unknown>; requireRead?(input: AutomationActor): Promise<unknown> }; hostId: string; defaults(input: { taskId: string; projectId: string; route: "plan" | "direct"; previous: AutomationConfig | null }): Promise<AutomationConfig>; plan?: { pause(input: { taskId: string; actorId: string }): Promise<void>; resume(input: { taskId: string; actorId: string }): Promise<void> }; log?(entry: AutomationLogEntry): void };
export type StartInput = AutomationActor & { requestKey: string; config: AutomationConfig };
export type ControlInput = AutomationActor & { actorName: string; revision: number };
