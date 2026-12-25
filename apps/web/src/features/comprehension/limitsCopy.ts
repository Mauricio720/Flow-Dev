export const ALL_UNITS_LABEL = "Tudo o que a fonte diz";
export const LIMITS_LABEL = "Limites da leitura";
export const DISCARDED_MODULES_LABEL = "Partes que não entraram";
export const UNCOVERED_RULES_LABEL = "Regras sem afirmação";
export const UNANSWERED_LABEL = "Perguntas sem resposta";
export const OUTSIDE_MARK = "Fora da explicação";

export const outsideText = (count: number) => count === 1 ? "1 afirmação não aparece na explicação acima" : `${count} afirmações não aparecem na explicação acima`;

export const DISCARD_REASON_TEXT: Record<string, string> = {
  shape: "Não seguiu o formato ou passou de um limite.",
  unknown_unit: "Citou uma afirmação que não existe ou deixou um elemento sem afirmação.",
  no_question: "Não respondia a uma pergunta válida do plano.",
  no_learning: "A pergunta não dizia o que se aprende com ela.",
  broken_link: "Apontava para algo que não existe.",
  unproven_number: "Trazia um valor que não está na evidência.",
  unsafe_scene: "A cena levaria texto da fonte, caminho, código ou segredo.",
  too_many: "Passou do limite de duas ilustrações.",
};
