import { randomInt } from "node:crypto";
import { fakeTelegramUrl } from "./environment";

const CHAT_ID_LIMIT = 2_000_000_000;

export async function sendStartToBot(link: string, username: string) {
  const code = new URL(link).searchParams.get("start");
  const chatId = randomInt(1, CHAT_ID_LIMIT);
  const message = { message_id: 1, chat: { id: chatId, type: "private" }, from: { id: chatId, username }, text: `/start ${code}` };
  await fetch(`${fakeTelegramUrl}/__updates`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ update_id: Date.now(), message }) });
}
