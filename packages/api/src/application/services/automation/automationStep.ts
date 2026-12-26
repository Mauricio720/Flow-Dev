import type { AutomationRecord } from "../../database/dao/automationDao";
import type { TickStep } from "../terminal/sessionTickStep";
import { automationCauseCode } from "./automationCauseCode";
import { decideAutomation, type AutomationDecision, type DecisionInput } from "./automationDecision";
import { decideExecutionAutomation } from "./automationExecutionDecision";
import { automationHistory } from "./automationHistory";
import { decidePausedAutomation } from "./automationPausedDecision";
import type { AutomationSituation } from "./automationSituationTypes";
import { AutomationStepApply } from "./automationStepApply";
import type { AutomationStepDeps } from "./automationStepDeps";
import { AutomationStepMoves } from "./automationStepMoves";

export class AutomationStep implements TickStep {
  readonly name = "automation";
  private readonly moves: AutomationStepMoves;
  private readonly actions: AutomationStepApply;

  constructor(private readonly deps: AutomationStepDeps) {
    this.moves = new AutomationStepMoves(deps);
    this.actions = new AutomationStepApply(deps, this.moves);
  }

  async run() {
    for (const record of await this.deps.automations.listForHost(this.deps.hostId)) {
      try {
        await this.advance(record);
      } catch (error) {
        this.moves.report(record, { event: "step_failed", code: automationCauseCode(error) });
      }
    }
  }

  private async advance(record: AutomationRecord) {
    const situation = await this.deps.guards.read(record);
    if (!situation) return;
    if (situation.workProblem) return this.holdOnWorkProblem(record, situation);
    const input = await this.decisionInput(record, situation);
    if (record.state === "paused") return this.advancePaused(record, input);
    const decision = record.stage === "execution" ? decideExecutionAutomation(input) : decideAutomation(input);
    if (decision.kind === "pause") return this.moves.pause({ ...record, stage: decision.stage }, decision.code, decision.reason);
    if (decision.kind === "complete") return this.moves.complete(record, situation);
    if (decision.kind === "adopt") return this.moves.adopt(record, decision.stage);
    if (decision.kind === "wait" || this.awaitsGuideTrigger(record, decision, situation)) return;
    await this.actions.run(record, decision, situation);
  }

  private awaitsGuideTrigger(record: AutomationRecord, decision: AutomationDecision, situation: AutomationSituation) {
    if (decision.kind !== "start" || decision.stage === "execution") return false;
    const ends = [situation.execution, situation.review, situation.qa, situation.regression].map((stage) => stage?.endedAt?.getTime());
    return this.deps.guides?.passed([record.id, decision.stage, ...ends].join(":")) === false;
  }

  private async decisionInput(record: AutomationRecord, situation: AutomationSituation): Promise<DecisionInput> {
    const history = automationHistory(await this.deps.automations.events(record.id));
    return { config: record.config, stage: record.stage, rules: record.stageRules, retries: record.stageRetries, ...history, situation };
  }

  private async holdOnWorkProblem(record: AutomationRecord, situation: AutomationSituation) {
    if (situation.publication?.state === "opened") return this.moves.complete(record, situation);
    if (record.state === "paused" && (record.pauseCode === "operator" || record.pauseCode === "work_changed")) return;
    await this.moves.pause(record, "work_changed", situation.workProblem!);
  }

  private async advancePaused(record: AutomationRecord, input: DecisionInput) {
    const decision = decidePausedAutomation({ ...input, pauseCode: record.pauseCode! });
    if (decision.kind === "complete") return this.moves.complete(record, input.situation);
    if (decision.kind === "resume") await this.moves.resume(record);
  }
}
