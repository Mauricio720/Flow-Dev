import { DIRECT_REVIEW_CRITERION } from "./directExecutionReviewScripts";
import { question, skillHumanComposition } from "./skillHumanComposition";

export const DOCUMENT_GOAL = "Evitar que um formulário incompleto seja enviado.";
export const DOCUMENT_RULE = "O formulário só envia com todas as tarefas concluídas.";
export const DOCUMENT_LIMIT = "Com tarefas pendentes, o envio é interrompido e o motivo aparece.";
export const DOCUMENT_PATH = "docs/specs/envio/spec.md";
export const DOCUMENT_TEXT = `# Envio do formulário\n\n${DOCUMENT_GOAL}\n${DOCUMENT_RULE}\n${DOCUMENT_LIMIT}\n`;
export const RULES_SUMMARY = "O envio depende das tarefas concluídas.";

const ILLUSTRATION = "illustration";
const CRITERIA_QUESTION = "q-aceite";

type UnitInput = { id: string; role: string; statement: string; path: string };

const claim = (text: string, ...unitIds: string[]) => ({ text, unitIds });
const emptyStep = (id: string) => ({ id, empty: true, summary: null });
const goalStep = { id: "goal", empty: false, summary: null };
const goalOf = (statement: string) => ({ statement: claim(statement, "u3"), problem: claim("Hoje o envio incompleto passa.", "u3"), audience: null, result: claim("Só chega o que está completo.", "u1"), outOfScope: null });

function unit({ id, role, statement, path }: UnitInput) {
  return { id, role, statement, kind: "rule", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path, excerpt: statement }], severity: null, state: null };
}

function specComposition() {
  const { plan, sections } = skillHumanComposition();
  const questions = plan.questions.filter(({ representation }) => representation !== ILLUSTRATION);
  const steps = [goalStep, emptyStep("change"), emptyStep("screens"), { id: "rules", empty: false, summary: claim(RULES_SUMMARY, "u1") }, emptyStep("pending"), emptyStep("coverage")];
  return { plan: { ...plan, questions }, goal: goalOf(DOCUMENT_GOAL), steps, sections: [{ ...sections[0]!, id: "rules" }] };
}

function criteriaComposition() {
  const accepted = { id: "aceite", questionId: CRITERIA_QUESTION, title: "O que o cartão mostra", unitIds: ["u3"], emphasis: "standard", depth: "essential", type: "text", body: "O cartão traz os critérios capturados." };
  const steps = [goalStep, emptyStep("change"), { id: "accepted", empty: false, summary: claim("O cartão mostra os critérios.", "u3") }, emptyStep("pending"), emptyStep("proof")];
  const goal = { ...goalOf(DIRECT_REVIEW_CRITERION), problem: null, result: null };
  return { plan: { mentalModel: "O cartão espelha o arquivo.", typicalMistake: null, questions: [{ ...question(CRITERIA_QUESTION, "text", null), unitIds: ["u3"] }] }, goal, steps, sections: [{ id: "accepted", title: null, opening: false, layout: "wide", modules: [accepted] }] };
}

const answersOf = (match: string, units: object[], composition: object) => ({ match, reading: { mode: "answer", value: { units } }, composing: { mode: "answer", value: composition } });

export function workDocumentAnswers() {
  const path = "spec.md";
  const units = [unit({ id: "u1", role: "requirements", statement: DOCUMENT_RULE, path }), unit({ id: "u2", role: "requirements", statement: DOCUMENT_LIMIT, path }), unit({ id: "u3", role: "goal", statement: DOCUMENT_GOAL, path })];
  return answersOf(DOCUMENT_RULE, units, specComposition());
}

export function criteriaAnswers() {
  return answersOf(DIRECT_REVIEW_CRITERION, [unit({ id: "u3", role: "accepted", statement: DIRECT_REVIEW_CRITERION, path: "criterios.md" })], criteriaComposition());
}
