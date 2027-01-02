import { AutomationStep } from "../application/services/automation/automationStep";
import { AutomationActions } from "../application/services/automation/automationActions";
import { AutomationGuards } from "../application/services/automation/automationGuards";
import { AutomationPauser } from "../application/services/automation/automationPauser";
import { AutomationRetry } from "../application/services/automation/automationRetry";
import { AutomationSituationReader } from "../application/services/automation/automationSituation";
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";
import { DrizzleAutomationSituationDao } from "./database/dao/automation/drizzleAutomationSituationDao";
import { createWorkCodeService } from "./workCodeComposition";
import { createMapSituation } from "./mapSituationComposition";
import type { WorkerParts } from "./sessionWorkerParts";
import type { AutomationGuideGate } from "../application/services/automation/automationGuideGate";
import { TaskSetLoader } from "../application/services/tasks-set/taskSetLoader";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";
import { DrizzleIssueClaimDao } from "./database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleWorkMachineDao } from "./database/dao/machines/drizzleWorkMachineDao";
import { applyAutomationAction } from "./automationStepActions";

export function buildAutomationStep(parts: WorkerParts, guideGate?: AutomationGuideGate) {
  const { database, identity, now, notifications, log } = parts;
  const automations = new DrizzleAutomationDao(database);
  const situations = new AutomationSituationReader(new DrizzleAutomationSituationDao(database), createWorkCodeService(database, identity.hostId), new TaskSetLoader(new DrizzleTaskSetReadDao(database)), createMapSituation(database, identity.hostId));
  const actions = new AutomationActions((record, decision) => applyAutomationAction({ parts, situations, automations, record, decision }));
  const pauser = new AutomationPauser(automations, ({ automationId, revision, taskId, projectId, reason }) => notifications.record({ code: "EV-29", taskId, projectId, occurrence: `automation:${automationId}:${revision}`, refs: { automationId }, detail: { kind: "text", text: reason } }));
  const checks = { claims: new DrizzleIssueClaimDao(database), planning: new DrizzleTerminalSessionDao(database), machines: new DrizzleWorkMachineDao(database) };
  const guards = new AutomationGuards(situations, identity.hostId, checks);
  return new AutomationStep({ automations, guards, actions, pauser, retry: new AutomationRetry(automations), guides: guideGate, hostId: identity.hostId, now, log: (entry) => log.info(entry.event, entry) });
}
