const REASON_LABELS: Record<string, string> = {
  shape: "formato inválido", unknown_unit: "afirmação sem referência válida", no_question: "pergunta sem módulo correspondente",
  no_learning: "pergunta sem aprendizado definido", broken_link: "ligação inválida", unproven_number: "número sem evidência",
  unsafe_scene: "cena insegura", too_many: "limite de ilustrações excedido",
};

export function refusalFor(title: string, reason: string) {
  return `“${title}” saiu: ${REASON_LABELS[reason] ?? "não passou na conferência"}.`;
}

export function discardRecord(module: unknown, reason: string) {
  const value = record(module);
  return { title: typeof value.title === "string" ? value.title : "Módulo sem título", type: typeof value.type === "string" ? value.type : "desconhecido", reason };
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
