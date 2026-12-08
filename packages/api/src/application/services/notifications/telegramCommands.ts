export const TELEGRAM_CONNECT_INSTRUCTION = "Conecte o Telegram na página Notificações do Flow Dev.";
export const TELEGRAM_TEXT_INSTRUCTION = "Para responder, toque num botão ou responda à mensagem da pergunta.";
export const TELEGRAM_UNLINKED_MESSAGE = "Este chat não está conectado ao Flow Dev";
export const TELEGRAM_LINK_EXPIRED_MESSAGE = "Este link expirou. Gere outro na página Notificações do Flow Dev";
export const TELEGRAM_CHAT_TAKEN_MESSAGE = "Este Telegram já está conectado a outra conta do Flow Dev. Mande /parar para desconectá-lo antes";
export const TELEGRAM_LINKED_MESSAGE = (name: string) => `Pronto! Este Telegram está conectado à conta de ${name} no Flow Dev`;
export const TELEGRAM_UNLINKED_CONFIRMATION = "Este Telegram foi desconectado do Flow Dev.";

export function parseTelegramCommand(text: string) {
  const start = text.match(/^\/start(?:@\w+)?(?:\s+([^\s]+))?$/);
  if (start) return { command: "start" as const, code: start[1] ?? "" };
  if (/^\/parar(?:@\w+)?$/.test(text)) return { command: "stop" as const };
  return { command: "message" as const };
}

export function telegramDisplayName(user: { username?: string; first_name?: string }) {
  return user.username ? `@${user.username}` : user.first_name ?? "Telegram";
}
