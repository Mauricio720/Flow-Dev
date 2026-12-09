const MESSAGES: Record<string, string> = {
  request_answered: "Esta pergunta já foi respondida",
  request_closed: "Esta pergunta foi encerrada",
  session_not_active: "A sessão não está mais ativa",
  session_control_denied: "Você não é mais a operadora deste trabalho",
  operator_required: "Você não é mais a operadora deste trabalho",
  issue_ineligible: "Você não é mais a operadora deste trabalho",
  answer_invalid: "A resposta não é válida para esta pergunta",
  answer_incomplete: "Responda todas as perguntas antes de enviar",
  telegram_secret_answer: "Pergunta sigilosa: responda no Flow Dev",
  telegram_answer_too_long: "A resposta excede o limite de caracteres permitido",
  telegram_answer_empty: "Escreva uma resposta antes de enviar",
};

export function telegramAnswerRefusal(error: unknown) {
  const reason = readReason(error) ?? "answer_invalid";
  return { code: reason, text: MESSAGES[reason] ?? MESSAGES.answer_invalid! };
}

function readReason(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  if ("reason" in error) return String(error.reason);
  return "cause" in error ? readReason(error.cause) : null;
}
