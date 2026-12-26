import type { AutomationDao } from "../../database/dao/automationDao";
import type { AutomationActions } from "./automationActions";
import type { AutomationGuideGate } from "./automationGuideGate";
import type { AutomationGuards } from "./automationGuards";
import type { AutomationLogEntry } from "./automationLog";
import type { AutomationPauser } from "./automationPauser";
import type { AutomationRetry } from "./automationRetry";

export type AutomationStepDeps = { automations: Pick<AutomationDao, "listForHost" | "transition" | "events">; guards: Pick<AutomationGuards, "read">; actions: Pick<AutomationActions, "apply">; pauser: Pick<AutomationPauser, "pause">; retry?: Pick<AutomationRetry, "record">; guides?: Pick<AutomationGuideGate, "passed">; hostId: string; now: () => Date; log(entry: AutomationLogEntry): void };
