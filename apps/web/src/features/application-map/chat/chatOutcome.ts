import type { MapChatRead, MapRequestSummary } from "../mapContract";

const TERMINAL_STATES = ["done", "failed", "cancelled"];

export function latestRequest(chat: MapChatRead | null): MapRequestSummary | null {
  return chat?.requests.at(-1) ?? null;
}

export function settledId(chat: MapChatRead) {
  const latest = latestRequest(chat);
  return latest && TERMINAL_STATES.includes(latest.state) ? latest.id : null;
}

export function announcement(chat: MapChatRead) {
  const latest = latestRequest(chat);
  if (latest?.state === "failed") return "O pedido falhou. Nada mudou no mapa.";
  if (latest?.state === "cancelled") return "Pedido cancelado.";
  const applied = latest?.result?.applied.length ?? 0;
  const refused = latest?.result?.refused.length ?? 0;
  const counts = applied || refused ? ` Gravados: ${applied}. Não gravados: ${refused}.` : "";
  const removal = chat.removal ? " Há uma remoção aguardando confirmação." : "";
  return `Pedido concluído.${counts}${removal}`;
}
