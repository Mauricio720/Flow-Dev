const DEFAULT_API_URL = "https://api.telegram.org";

export type TelegramConfig = { token: string; username: string; apiUrl: string };

export function readTelegramConfig(env: NodeJS.ProcessEnv): TelegramConfig | null {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const username = env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "").trim();
  if (!token || !username) return null;
  return { token, username, apiUrl: (env.TELEGRAM_API_URL ?? DEFAULT_API_URL).replace(/\/$/, "") };
}
