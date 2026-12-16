import type { SessionScriptStep } from "./sessionScript";

export const FIRST_TOKENS_ANSWER = "Primeira resposta.";
export const SECOND_TOKENS_ANSWER = "Segunda resposta.";

export const TOKENS_SCRIPT: SessionScriptStep[] = [
  { kind: "text", text: FIRST_TOKENS_ANSWER },
  { kind: "tokens", input: 1200, cacheRead: 250_000, cacheWrite: 8000, output: 3400 },
  { kind: "end_turn" },
  { kind: "wait_message" },
  { kind: "text", text: SECOND_TOKENS_ANSWER },
  { kind: "tokens", input: 2400, cacheRead: 500_000, cacheWrite: 8000, output: 6800 },
  { kind: "end_turn" },
];
