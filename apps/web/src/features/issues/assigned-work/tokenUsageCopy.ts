import type { ExecutionSession } from "./executionContract";

export const AWAITING_TOKENS_NOTE = "Tokens · aguardando a primeira resposta";
export const UNRECORDED_TOKENS_NOTE = "Tokens · não registrado";

type Tokens = NonNullable<ExecutionSession["tokens"]>;

function countText(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

export function tokenTotalText({ total }: Tokens) {
  return `Tokens · ${countText(total)} no total`;
}

export function tokenBreakdownText({ input, cacheRead, cacheWrite, output }: Tokens) {
  return `Entrada ${countText(input)} · Cache ${countText(cacheRead + cacheWrite)} · Saída ${countText(output)}`;
}
