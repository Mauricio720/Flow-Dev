import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { createTelegramLinkService } from "../src/application/services/notifications/telegramLinkService";
import { hashTelegramLinkCode } from "../src/application/services/notifications/telegramLinkCode";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleTelegramLinkCodesDao } from "../src/infra/database/dao/notifications/drizzleTelegramLinkCodesDao";
import { DrizzleTelegramLinksDao } from "../src/infra/database/dao/notifications/drizzleTelegramLinksDao";
import { telegramLinkCodes, userNotificationChannels, userTelegramLinks } from "../src/infra/database/schema";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

const NOW = new Date("2026-12-08T12:00:00Z");

async function fixture(codes?: string[]) {
  const setup = await publishedTask();
  let at = NOW;
  let index = 0;
  const channelRows = new DrizzleNotificationChannelsDao(setup.database);
  const links = new DrizzleTelegramLinksDao(setup.database);
  const codesDao = new DrizzleTelegramLinkCodesDao(setup.database);
  const service = createTelegramLinkService({ codes: codesDao, links, channels: createNotificationChannelPreferences({ channels: channelRows, clock: () => at }), deliveries: new DrizzleNotificationDeliveryDao(setup.database), clock: () => at, ...(codes ? { generateCode: () => codes[index++]! } : {}), username: "@flow_bot" });
  return { ...setup, service, links, codesDao, setTime: (date: Date) => { at = date; }, nextCode: () => codes[index]! };
}

const start = (code: string, chatId = 42, displayName = "@ana") => ({ code, chatId, fromId: chatId, displayName });

describe("Telegram link service", () => {
  it("stores only the hash and links a private chat with all groups enabled", async () => {
    const setup = await fixture();
    try {
      const link = await setup.service.createLink(setup.ownerId);
      const code = link.url.split("start=")[1]!;
      expect(link).toEqual({ url: `https://t.me/flow_bot?start=${code}`, expiresAt: new Date(NOW.getTime() + 15 * 60_000) });
      const [storedCode] = await setup.database.select().from(telegramLinkCodes);
      expect(storedCode).toMatchObject({ userId: setup.ownerId, codeHash: hashTelegramLinkCode(code), expiresAt: link.expiresAt });
      expect(storedCode?.codeHash).not.toBe(code);
      expect(code).toMatch(/^[A-Za-z0-9_-]{32}$/);
      expect(await setup.service.consumeStart(start(code))).toBe("linked");
      expect(await setup.links.findByUser(setup.ownerId)).toMatchObject({ chatId: 42, displayName: "@ana" });
      const [channel] = await setup.database.select().from(userNotificationChannels).where(eq(userNotificationChannels.channel, "telegram"));
      expect(channel).toMatchObject({ enabled: true, waitingEnabled: true, completedEnabled: true, failuresEnabled: true });
      expect(await setup.database.select().from(telegramLinkCodes)).toEqual([]);
    } finally { await closeTaskFixture(); }
  });
  it("expires links at 15 minutes and rejects a reused code", async () => {
    const setup = await fixture();
    try {
      const link = await setup.service.createLink(setup.ownerId);
      const code = link.url.split("start=")[1]!;
      setup.setTime(new Date(NOW.getTime() + 16 * 60_000));
      expect(await setup.service.consumeStart(start(code))).toBe("expired");
      expect(await setup.links.findByUser(setup.ownerId)).toBeNull();
      setup.setTime(NOW);
      const next = await setup.service.createLink(setup.ownerId);
      expect(await setup.service.consumeStart(start(next.url.split("start=")[1]!))).toBe("linked");
      expect(await setup.service.consumeStart(start(next.url.split("start=")[1]!))).toBe("expired");
    } finally { await closeTaskFixture(); }
  });
  it("invalidates an older code and refuses a chat linked to another account", async () => {
    const setup = await fixture(["A".repeat(32), "B".repeat(32), "C".repeat(32)]);
    try {
      const anaCode = setup.nextCode();
      await setup.service.createLink(setup.ownerId);
      const activeAnaCode = setup.nextCode();
      await setup.service.createLink(setup.ownerId);
      expect(await setup.service.consumeStart(start(anaCode))).toBe("expired");
      expect(await setup.service.consumeStart(start(activeAnaCode))).toBe("linked");
      const brunoCode = setup.nextCode();
      await setup.service.createLink(setup.readerId);
      expect(await setup.service.consumeStart(start(brunoCode, 42, "@bruno"))).toBe("chat_taken");
      expect(await setup.links.findByUser(setup.ownerId)).toMatchObject({ chatId: 42, displayName: "@ana" });
      expect(await setup.codesDao.findByHash(hashTelegramLinkCode(brunoCode))).not.toBeNull();
    } finally { await closeTaskFixture(); }
  });
  it("replaces the current chat when the same account connects another one", async () => {
    const setup = await fixture(["A".repeat(32), "B".repeat(32)]);
    try {
      const first = setup.nextCode();
      await setup.service.createLink(setup.ownerId);
      await setup.service.consumeStart(start(first));
      const second = setup.nextCode();
      await setup.service.createLink(setup.ownerId);
      await setup.service.consumeStart(start(second, 77, "@ana_new"));
      expect(await setup.links.findByChat(42)).toBeNull();
      expect(await setup.links.findByUser(setup.ownerId)).toMatchObject({ chatId: 77, displayName: "@ana_new" });
    } finally { await closeTaskFixture(); }
  });
});
