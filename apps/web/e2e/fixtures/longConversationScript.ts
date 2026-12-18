import { CHECKS_QUESTION, VISIBILITY_QUESTION, type SessionScriptStep } from "./sessionScript";

const MESSAGE_COUNT = 8;
const FILLER = "Analisei mais um trecho do repositório e registrei o que encontrei para a próxima etapa do trabalho.";

export const LONG_OPENING = "Mensagem 1 da análise.";
export const LONG_CLOSING = "Respostas recebidas, seguindo com o plano.";

const messages = Array.from({ length: MESSAGE_COUNT }, (_, index) => ({ kind: "text", text: `Mensagem ${index + 1} da análise.\n\n${FILLER}\n\n${FILLER}` }));
const questions = [
  { question: VISIBILITY_QUESTION, header: "Visibilidade", multiSelect: false, options: [{ label: "Só membros (Recomendado)", description: "Apenas quem é do projeto" }, { label: "Qualquer pessoa", description: "Também visitantes" }] },
  { question: CHECKS_QUESTION, header: "Verificações", multiSelect: true, options: [{ label: "lint", description: "ESLint" }, { label: "test", description: "Vitest" }] },
];

export const LONG_CONVERSATION_SCRIPT: SessionScriptStep[] = [...messages, { kind: "ask", questions }, { kind: "text", text: LONG_CLOSING }, { kind: "end_turn" }];
