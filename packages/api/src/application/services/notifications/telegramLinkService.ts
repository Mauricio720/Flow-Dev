import type { NotificationDeliveryDao } from "../../database/dao/notificationDeliveryDao";
import type { TelegramLinkCodesDao } from "../../database/dao/telegramLinkCodesDao";
import type { TelegramLinksDao } from "../../database/dao/telegramLinksDao";
import type { NotificationChannelPreferences } from "./notificationChannelPreferences";
import { generateTelegramLinkCode, hashTelegramLinkCode } from "./telegramLinkCode";

const LINK_TTL_MS = 15 * 60 * 1000;
const ALL_GROUPS = { waiting: true, completed: true, failures: true };
type LinkResult = "linked" | "expired" | "chat_taken";

export function createTelegramLinkService(input: { codes: TelegramLinkCodesDao; links: TelegramLinksDao; channels: NotificationChannelPreferences; deliveries: Pick<NotificationDeliveryDao, "discardPendingForChannel">; clock?: () => Date; generateCode?: () => string; username: string }) {
  const clock = input.clock ?? (() => new Date());
  const generateCode = input.generateCode ?? generateTelegramLinkCode;
  const username = input.username.replace(/^@/, "").trim();
  return {
    createLink: async (userId: string) => {
      const now = clock();
      const code = generateCode();
      const expiresAt = new Date(now.getTime() + LINK_TTL_MS);
      await input.codes.upsert({ userId, codeHash: hashTelegramLinkCode(code), expiresAt, createdAt: now });
      return { url: `https://t.me/${username}?start=${code}`, expiresAt };
    },
    consumeStart: async (payload: { chatId: number; fromId: number; displayName: string; code: string }): Promise<LinkResult> => consumeStart(input, payload, clock()),
    unlink: async (userId: string) => unlink(input, userId),
    unlinkChat: async (chatId: number) => {
      const link = await input.links.findByChat(chatId);
      if (!link) return false;
      await unlink(input, link.userId);
      return true;
    },
    findByChat: (chatId: number) => input.links.findByChat(chatId),
  };
}

async function consumeStart(input: Parameters<typeof createTelegramLinkService>[0], payload: { chatId: number; fromId: number; displayName: string; code: string }, now: Date): Promise<LinkResult> {
  if (payload.fromId !== payload.chatId) return "expired";
  const codeHash = hashTelegramLinkCode(payload.code);
  const code = await input.codes.findByHash(codeHash);
  if (!code || code.expiresAt <= now) { await input.codes.deleteByHash(codeHash); return "expired"; }
  const existing = await input.links.findByChat(payload.chatId);
  if (existing && existing.userId !== code.userId) return "chat_taken";
  const linked = await input.links.link({ userId: code.userId, chatId: payload.chatId, displayName: payload.displayName, linkedAt: now });
  if (!linked) return "chat_taken";
  await input.codes.deleteByHash(codeHash);
  await input.channels.updateChannel(code.userId, { channel: "telegram", enabled: true, groups: ALL_GROUPS });
  return "linked";
}

async function unlink(input: Parameters<typeof createTelegramLinkService>[0], userId: string) {
  await input.links.unlink(userId);
  await input.channels.updateChannel(userId, { channel: "telegram", enabled: false });
  await input.deliveries.discardPendingForChannel(userId, "telegram", "unlinked");
}
