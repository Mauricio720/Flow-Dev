import { dayAndMinute } from "./routeSwitchCopy";
import type { CriteriaView } from "./sessionContract";

export const CRITERIA_CARD_TITLE = "Critérios de aceite";
export const APPROVE_CRITERIA_LABEL = "Aprovar critérios";
export const APPROVE_AND_AUTOMATE_LABEL = "Aprovar e automatizar";
export const REQUEST_ADJUSTMENT_LABEL = "Pedir ajuste";
export const ADJUSTMENT_FIELD_LABEL = "O que ajustar";
export const SEND_ADJUSTMENT_LABEL = "Enviar ajuste";
export const ADJUSTMENT_REQUIRED_MESSAGE = "Escreva o que ajustar.";
export const ADJUSTMENT_LIMIT_MESSAGE = "O ajuste pode ter até 2.000 caracteres.";
export const CRITERIA_ADJUSTMENT_LIMIT = 2_000;
export const CRITERIA_WAITING_LABEL = "Aguardando a pessoa operadora decidir os critérios";
export const CRITERIA_EXPIRED_LABEL = "Proposta expirada: a sessão terminou antes da decisão.";

export function criteriaSourceLabel(criteria: Pick<CriteriaView, "path" | "version">) {
  return `${criteria.path} · versão ${criteria.version}`;
}

export function criteriaStateNote(criteria: Pick<CriteriaView, "state" | "decidedBy" | "decidedAt" | "adjustment">) {
  const decidedAt = criteria.decidedAt ? dayAndMinute(criteria.decidedAt) : "";
  if (criteria.state === "approved") return `Aprovados por ${criteria.decidedBy} em ${decidedAt}`;
  if (criteria.state === "adjust_requested") return `Ajuste pedido por ${criteria.decidedBy} em ${decidedAt}: ${criteria.adjustment}`;
  if (criteria.state === "expired") return CRITERIA_EXPIRED_LABEL;
  return CRITERIA_WAITING_LABEL;
}
