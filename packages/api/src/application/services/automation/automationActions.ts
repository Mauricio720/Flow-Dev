import type { AutomationRecord } from "../../database/dao/automationDao";
import type { AutomationDecision } from "./automationDecision";

export type AutomationActionHandler = (record: AutomationRecord, decision: Extract<AutomationDecision, { kind: "start" | "request" }>) => Promise<unknown>;

export class AutomationActions {
  constructor(private readonly handle: AutomationActionHandler) {}
  apply(record: AutomationRecord, decision: Extract<AutomationDecision, { kind: "start" | "request" }>): Promise<unknown> {
    return this.handle(record, decision);
  }
}
