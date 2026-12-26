import type { AutomationRecord } from "../../database/dao/automationDao";
import { changedLockedStage } from "./automationConfigChange";
import type { AutomationConfig } from "./automationTypes";

export function requireEditableConfig(record: AutomationRecord, config: AutomationConfig) {
  return changedLockedStage(record.config, config, record.stage);
}
