import type { SessionScriptStep } from "./sessionScript";

export const FAILOVER_QUESTION = "Pode continuar com a análise?";
export const FAILOVER_SUCCESSOR_TEXT = "Continuando na conta nova.";
export const OLD_SESSION_NOTE = "O limite de uso da conta foi atingido. A sessão continua em outra conta, numa sessão nova.";
export const SUCCESSOR_NOTE = "Continuação de uma sessão que atingiu o limite de uso.";
const LIMIT_DETAIL = "You've hit your 5-hour limit · resets 8:30pm (America/Sao_Paulo)";
const QUESTION = [{ question: FAILOVER_QUESTION, header: "Confirmação", multiSelect: false, options: [{ label: "Sim (Recomendado)", description: "Segue com a análise" }, { label: "Não", description: "Para aqui" }] }];

export const ASK_THEN_LIMIT: SessionScriptStep[] = [
  { kind: "text", text: "Antes de continuar, uma pergunta." },
  { kind: "ask", questions: QUESTION },
  { kind: "crash", detail: LIMIT_DETAIL, limit: true },
];

export const SUCCESSOR_HOLD: SessionScriptStep[] = [
  { kind: "text", text: FAILOVER_SUCCESSOR_TEXT },
  { kind: "end_turn" },
  { kind: "wait_message" },
];
