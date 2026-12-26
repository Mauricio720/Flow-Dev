import type { AutomationView } from "./automationContract";

const KEPT_ACTIONS: readonly string[] = ["stop", "view_terminal", "pause"];

export function hidesManualActions(automation: AutomationView | null): boolean {
  return automation?.state === "running";
}

export function allowedActions<Action extends string>(actions: readonly Action[], locked: boolean): Action[] {
  return locked ? actions.filter((action) => KEPT_ACTIONS.includes(action)) : [...actions];
}
