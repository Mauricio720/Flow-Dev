import type { AutomationDao, AutomationRecord } from "../../database/dao/automationDao";
import { automationLog, automationLogEntry } from "./automationLog";
import { automationEligibility, criteriaApprovalRequired, planRequired } from "./automationEligibility";
import { validateAutomationStart } from "./automationStartChecks";
import { automationView, type AutomationGetView, type AutomationView } from "./automationView";
import { TaskError } from "../tasks/taskErrors";
import { requireEditableConfig } from "./automationControls";
import { parseAutomationConfig, requireStageShape } from "./automationConfigParse";
import { lockedStages } from "./automationConfigChange";
import { createOrRecoverAutomation } from "./automationCreate";
import type { AutomationActor, AutomationServiceDeps, ControlInput, StartInput } from "./automationServiceTypes";

export class AutomationService {
  constructor(private readonly deps: AutomationServiceDeps) {}
  async get(input: { projectId: string; taskId: string; actorId?: string }): Promise<AutomationGetView> {
    if (input.actorId && this.deps.authorization.requireRead) await this.deps.authorization.requireRead({ ...input, actorId: input.actorId });
    const [situation, work, latest] = await Promise.all([this.deps.situations.read(input), this.deps.readiness.read(input), this.deps.automations.findLatest(input.taskId)]);
    const defaults = await this.deps.defaults({ ...input, route: situation.route, previous: latest?.config ?? null });
    const shown = latest && latest.state !== "cancelled" ? latest : null;
    return { eligibility: automationEligibility(situation, work, { approvingCriteria: true }), requiresCriteriaApproval: criteriaApprovalRequired(situation, work), requiresPlan: planRequired(situation, work), route: situation.route, defaults, automation: shown ? automationView(shown, await this.deps.automations.events(shown.id), situation) : null };
  }
  async start(input: StartInput): Promise<AutomationView> {
    const existing = await this.findStarted(input);
    if (existing) return existing;
    const { situation, config, stage } = await this.validate(input, false);
    const created = await createOrRecoverAutomation(this.deps, { taskId: input.taskId, projectId: input.projectId, hostId: this.deps.hostId, startedBy: input.actorId, requestKey: input.requestKey, state: "running", stage, config, stageRules: { roundLimit: config.roundLimit, acceptCaveats: config.acceptCaveats } });
    this.report(created, "started", "operator");
    return automationView(created, [], situation);
  }
  async findStarted(input: AutomationActor & { requestKey: string }): Promise<AutomationView | null> {
    await this.requireOperator(input, "automation.start");
    const existing = await this.deps.automations.findByRequestKey(input.actorId, input.requestKey);
    if (existing && existing.taskId !== input.taskId) throw new TaskError("request_key_reused");
    if (existing) return automationView(existing);
    if (await this.deps.automations.findActive(input.taskId)) throw new TaskError("automation_active");
    return null;
  }
  async validateStart(input: StartInput) {
    await this.validate(input, true);
  }
  async pause(input: ControlInput): Promise<AutomationView> {
    const record = await this.requireCurrent(input, "automation.pause", "running");
    const paused = await this.transition(record, { state: "paused", pauseCode: "operator", pauseReason: `Pausada por ${input.actorName}`, pausedBy: input.actorId }, { kind: "paused", stage: record.stage, actorId: input.actorId, detail: `Pausada por ${input.actorName}` });
    this.report(record, "paused", "operator");
    if (record.stage === "execution") await this.deps.plan?.pause(input);
    return paused;
  }
  async resume(input: ControlInput): Promise<AutomationView> {
    const record = await this.requireCurrent(input, "automation.resume", "paused");
    const resumed = await this.transition(record, { state: "running", pauseCode: null, pauseReason: null, pausedBy: null, stageRetries: 0, hostId: this.deps.hostId, startedBy: input.actorId }, { kind: "resumed", stage: record.stage, actorId: input.actorId });
    this.report(record, "resumed", "operator");
    if (record.stage === "execution") await this.deps.plan?.resume(input);
    return resumed;
  }
  async update(input: ControlInput & { config: StartInput["config"] }): Promise<AutomationView> {
    const record = await this.requireCurrent(input, "automation.update");
    const config = parseAutomationConfig(input.config);
    if (requireEditableConfig(record, config)) throw new TaskError("automation_stage_started");
    const { route } = await this.deps.situations.read(input);
    requireStageShape(route, config);
    await this.deps.checks.validate({ projectId: input.projectId, taskId: input.taskId, actorId: input.actorId, config, locked: lockedStages(record.stage) });
    const updated = await this.transition(record, { config }, { kind: "config_changed", stage: record.stage, actorId: input.actorId });
    this.report(record, "updated", "operator");
    return updated;
  }
  async cancel(input: ControlInput): Promise<AutomationView> {
    const record = await this.requireCurrent(input, "automation.cancel");
    const cancelled = await this.transition(record, { state: "cancelled", pauseCode: null, pauseReason: null, pausedBy: null, endedAt: new Date() });
    this.report(record, "cancelled", "operator");
    return cancelled;
  }
  private async validate(input: StartInput, approvingCriteria: boolean) {
    const [situation, work] = await Promise.all([this.deps.situations.read(input), this.deps.readiness.read(input)]);
    const { config, stage } = validateAutomationStart({ config: input.config, situation, work, approvingCriteria });
    await this.deps.checks.validate({ projectId: input.projectId, taskId: input.taskId, actorId: input.actorId, config, locked: [] });
    return { situation, config, stage };
  }
  private report(record: AutomationRecord, event: string, code: string) {
    if (this.deps.log) automationLog(this.deps.log, automationLogEntry(record, { event, code, at: new Date() }));
  }
  private requireOperator({ projectId, taskId, actorId }: AutomationActor, action: string) {
    return this.deps.authorization.requireOperate({ projectId, taskId, actorId }, { action });
  }
  private async requireCurrent(input: ControlInput, action: string, state?: "running" | "paused") {
    await this.requireOperator(input, action);
    const record = await this.deps.automations.findActive(input.taskId);
    if (!record || record.revision !== input.revision || state && record.state !== state) throw new TaskError("automation_changed");
    return record;
  }
  private async transition(record: AutomationRecord, next: Parameters<AutomationDao["transition"]>[0]["next"], event?: Parameters<AutomationDao["transition"]>[0]["event"]) {
    const updated = await this.deps.automations.transition({ id: record.id, revision: record.revision, next, event });
    if (!updated) throw new TaskError("automation_changed");
    const [events, situation] = await Promise.all([this.deps.automations.events(updated.id), this.deps.situations.read({ taskId: updated.taskId, projectId: updated.projectId })]);
    return automationView(updated, events, situation);
  }
}
