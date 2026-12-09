export type TelegramResolutionKind = "answered" | "answered_in_app" | "closed";

export function buildTelegramResolution(kind: TelegramResolutionKind, answerLabel?: string) {
  const text = kind === "closed" ? "Encerrada" : kind === "answered_in_app" ? "✅ Respondida no Flow Dev" : `✅ Respondida: ${answerLabel ?? ""}`.trim();
  return { text, buttons: [] as { label: string; data: string }[][] };
}
