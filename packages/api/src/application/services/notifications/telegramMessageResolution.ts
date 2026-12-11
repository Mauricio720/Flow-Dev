export type TelegramResolutionKind = "answered" | "answered_in_app" | "closed";
import { escapeAgentHtml } from "./agentTextEscape";
import type { TelegramText } from "./telegramText";

export function buildTelegramResolution(kind: TelegramResolutionKind, answerLabel?: string) {
  const text = kind === "closed" ? "Encerrada" : kind === "answered_in_app" ? "✅ Respondida no Flow Dev" : `✅ Respondida: ${answerLabel ?? ""}`.trim();
  const formatted: TelegramText = { html: escapeAgentHtml(text), plain: text };
  return { text: formatted, buttons: [] as { label: string; data: string }[][] };
}
