import type { AutomationConfig, AutomationStage } from "./automationTypes";

const STAGES: AutomationStage[] = ["execution", "review", "qa", "regression", "publication"];
const CONFIG_KEYS: Partial<Record<AutomationStage, keyof AutomationConfig>> = { review: "review", qa: "qa", regression: "regression", publication: "publication" };

export function lockedStages(current: AutomationStage) { return STAGES.slice(0, STAGES.indexOf(current) + 1); }

export function changedLockedStage(previous: AutomationConfig, next: AutomationConfig, current: AutomationStage): AutomationStage | null {
  return lockedStages(current).find((stage) => { const key = CONFIG_KEYS[stage]; return key !== undefined && JSON.stringify(previous[key]) !== JSON.stringify(next[key]); }) ?? null;
}
