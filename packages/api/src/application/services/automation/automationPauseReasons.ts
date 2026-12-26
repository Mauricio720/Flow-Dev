import type { AutomationStage } from "./automationTypes";

const STAGE_NAMES: Record<AutomationStage, string> = { execution: "a Execução", review: "a Revisão", qa: "o QA", regression: "a Regressão", publication: "a Publicação" };

export function stageStoppedReason(stage: AutomationStage) {
  return `Você parou ${STAGE_NAMES[stage]}`;
}

export function caveatsReason(stage: AutomationStage) {
  const name = stage === "qa" ? "O QA" : stage === "review" ? "A Revisão" : stageNames(stage);
  return `${name} terminou com ressalvas`;
}

export function roundLimitReason(stage: AutomationStage, limit: number) {
  const name = stage === "qa" ? "O QA" : stage === "review" ? "A Revisão" : stageNames(stage);
  return `${name} chegou ao limite de ${limit} rodadas sem aprovação`;
}

export function stageFailureReason(stage: AutomationStage, reason: string | null) {
  return reason ?? `Não foi possível concluir ${STAGE_NAMES[stage]}.`;
}

function stageNames(stage: AutomationStage) {
  return STAGE_NAMES[stage].replace(/^a /, "A ").replace(/^o /, "O ");
}
