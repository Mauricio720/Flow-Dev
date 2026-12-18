import type { QuestionItem } from "./sessionContract";

export const QUESTION_TABS_LABEL = "Perguntas do pedido";
export const TAB_ANSWERED_NOTE = "respondida";
export const TAB_PENDING_NOTE = "sem resposta";

export function questionTabTitle(question: QuestionItem, index: number) {
  const header = question.header.trim();
  return header ? header : `Pergunta ${index + 1}`;
}
