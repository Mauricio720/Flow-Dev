import { skillHumanComposition } from "./skillHumanComposition";

export const DOCUMENT_RULE = "O formulário só envia com todas as tarefas concluídas.";
export const DOCUMENT_LIMIT = "Com tarefas pendentes, o envio é interrompido e o motivo aparece.";
export const DOCUMENT_PATH = "docs/specs/envio/spec.md";
export const DOCUMENT_TEXT = `# Envio do formulário\n\n${DOCUMENT_RULE}\n${DOCUMENT_LIMIT}\n`;

const ILLUSTRATION = "illustration";

function unit(id: string, statement: string) {
  return { id, role: "rules", statement, kind: "rule", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "spec.md", excerpt: statement }], severity: null, state: null };
}

function documentComposition() {
  const { plan, sections } = skillHumanComposition();
  const questions = plan.questions.filter(({ representation }) => representation !== ILLUSTRATION);
  return { plan: { ...plan, questions }, sections: sections.filter(({ modules }) => modules.every(({ type }) => type !== ILLUSTRATION)) };
}

export function workDocumentAnswers() {
  return { match: DOCUMENT_RULE, reading: { mode: "answer", value: { units: [unit("u1", DOCUMENT_RULE), unit("u2", DOCUMENT_LIMIT)] } }, composing: { mode: "answer", value: documentComposition() } };
}
