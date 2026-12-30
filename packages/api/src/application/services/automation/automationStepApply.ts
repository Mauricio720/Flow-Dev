import type { AutomationRecord, NewAutomationEvent } from "../../database/dao/automationDao";
import { TaskError } from "../tasks/taskErrors";
import { taskErrorMessage } from "../tasks/taskErrorMessage";
import { automationCauseCode } from "./automationCauseCode";
import type { AutomationDecision } from "./automationDecision";
import { REGRESSION_RERUN_DETAIL } from "./automationHistory";
import { automationRequestEvent } from "./automationRequestEvent";
import type { AutomationSituation } from "./automationSituationTypes";
import { cycleOf, isRegressionRerun } from "./automationStageState";
import type { AutomationStepDeps } from "./automationStepDeps";
import type { AutomationStepMoves } from "./automationStepMoves";

const START_FAILED_REASON = "Não foi possível iniciar a etapa.";

export type ActionDecision = Extract<AutomationDecision, { kind: "start" | "request" }>;
type Applied = { record: AutomationRecord; decision: ActionDecision; situation: AutomationSituation };

export class AutomationStepApply {
  constructor(private readonly deps: AutomationStepDeps, private readonly moves: AutomationStepMoves) {}

  async run(record: AutomationRecord, decision: ActionDecision, situation: AutomationSituation) {
    const reserved = await this.reserve({ record, decision, situation });
    if (!reserved) return;
    try {
      const result = await this.deps.actions.apply(reserved, decision);
      await this.confirm({ record: reserved, decision, situation }, result);
    } catch (error) {
      await this.fail({ record: reserved, decision, situation }, error);
    }
  }

  private reserve({ record, decision, situation }: Applied) {
    const stageRules = { roundLimit: record.config.roundLimit, acceptCaveats: record.config.acceptCaveats };
    const changed = decision.stage !== record.stage ? { stageRules, stageRetries: 0 } : {};
    const event = decision.kind === "request" ? automationRequestEvent(decision, situation) : undefined;
    return this.deps.automations.transition({ id: record.id, revision: record.revision, next: { stage: decision.stage, sequence: record.sequence + 1, ...changed }, event });
  }

  private async confirm({ record, decision, situation }: Applied, result: unknown) {
    const publicationId = decision.stage === "publication" ? publicationIdOf(result) : null;
    const next = publicationId ? { publicationId } : {};
    const round = cycleOf(decision.stage, situation)?.round ?? null;
    const action = decision.kind === "request" ? decision.action : null;
    if (action === "retry" && this.deps.retry) {
      await this.deps.retry.record(record, { next, round });
      return this.moves.report(record, { event: "retried", code: action, round });
    }
    const rerun = action === null && decision.stage === "regression" && isRegressionRerun(situation.regression, Boolean(situation.baseConflict));
    const event: NewAutomationEvent | undefined = rerun ? { kind: "retried", stage: "regression", round, detail: REGRESSION_RERUN_DETAIL, actorId: null } : undefined;
    if (publicationId || event) await this.deps.automations.transition({ id: record.id, revision: record.revision, next, event });
    if (action) return this.moves.report(record, { event: "requested", code: action, round });
    this.moves.report(record, { event: rerun ? "retried" : "stage_started", code: rerun ? "rerun" : "started", round });
  }

  private async fail({ record, decision, situation }: Applied, error: unknown) {
    this.moves.report(record, { event: "step_failed", code: automationCauseCode(error) });
    if (error instanceof TaskError && error.reason === "publication_base_conflict") return;
    if (error instanceof TaskError) return this.moves.pause(record, "work_changed", error.fieldErrors?.message ?? taskErrorMessage(error.reason, error.fieldErrors));
    if (record.stageRetries > 0) return this.moves.pause(record, "stage_failed", START_FAILED_REASON);
    const round = cycleOf(decision.stage, situation)?.round ?? null;
    await this.deps.retry?.record(record, { round });
    this.moves.report(record, { event: "retried", code: "start_failed", round });
  }
}

function publicationIdOf(result: unknown) {
  if (!result || typeof result !== "object" || !("id" in result)) return null;
  return typeof result.id === "string" ? result.id : null;
}
