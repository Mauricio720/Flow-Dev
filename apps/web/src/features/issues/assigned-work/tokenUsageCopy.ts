import type { ExecutionSession } from "./executionContract";

export const SESSION_TOKENS_LABEL = "Tokens da sessão";
export const TOKENS_TOTAL_SUFFIX = "no total";
export const AWAITING_TOKENS_NOTE = "Tokens · aguardando a primeira resposta";
export const UNRECORDED_TOKENS_NOTE = "Tokens · não registrado";

type Tokens = NonNullable<ExecutionSession["tokens"]>;

function countText(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

export function tokenTotalText({ total }: Tokens) {
  return countText(total);
}

export function tokenBreakdownText({ input, cacheRead, cacheWrite, output }: Tokens) {
  return `Entrada ${countText(input)} · Cache ${countText(cacheRead + cacheWrite)} · Saída ${countText(output)}`;
}
