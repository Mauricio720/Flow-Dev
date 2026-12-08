import { afterEach, describe, expect, it } from "vitest";
import { userNotificationChannels, userNotificationSettings, userTelegramLinks } from "../src/infra/database/schema";
import { channelsCaller, LINK_NOW } from "./support/notificationChannelsRouter";
import { closeTaskFixture, taskFixture } from "./task-api-support";

const ALL_ON = { waiting: true, completed: true, failures: true };

afterEach(closeTaskFixture);

async function anaBeforeTheDelivery() {
  const setup = await taskFixture();
  await setup.database.insert(userNotificationSettings).values({ userId: setup.ownerId, email: "ana@exemplo.com", emailConfirmedAt: LINK_NOW, unsubscribeTokenHash: "hash" });
  await setup.database.insert(userNotificationChannels).values({ userId: setup.ownerId, channel: "email", failuresEnabled: false });
  return setup;
}

const connect = (setup: Awaited<ReturnType<typeof taskFixture>>) => setup.database.insert(userTelegramLinks).values({ userId: setup.ownerId, chatId: 900, displayName: "@ana", linkedAt: LINK_NOW });

describe("V-12g notification preferences and Telegram router", () => {
  it("returns the channels of a person with the previous e-mail choice and no Telegram", async () => {
    const setup = await anaBeforeTheDelivery();
    const view = await channelsCaller(setup, setup.ownerId).settings.get();
    expect(view.channels).toEqual({
      email: { enabled: true, groups: { waiting: true, completed: true, failures: false }, available: true, lastFailureAt: null },
      app: { enabled: true, groups: ALL_ON, available: true, lastFailureAt: null },
      telegram: { enabled: false, groups: ALL_ON, available: false, lastFailureAt: null },
    });
    expect(view.telegram).toEqual({ configured: true, linked: false, displayName: null });
  });
  it("updates one channel and keeps the others", async () => {
    const setup = await anaBeforeTheDelivery();
    const ana = channelsCaller(setup, setup.ownerId);
    const view = await ana.settings.updateChannel({ channel: "telegram", groups: { completed: false } });
    expect(view.channels.telegram.groups).toEqual({ waiting: true, completed: false, failures: true });
    expect(view.channels.email.groups).toEqual({ waiting: true, completed: true, failures: false });
    expect((await ana.settings.updateChannel({ channel: "app", enabled: false })).channels.app.enabled).toBe(false);
  });
  it("creates a 15 minute link only when the bot is configured", async () => {
    const setup = await anaBeforeTheDelivery();
    const link = await channelsCaller(setup, setup.ownerId).telegram.createLink();
    expect(link).toEqual({ url: expect.stringMatching(/^https:\/\/t\.me\/flow_bot\?start=[A-Za-z0-9_-]{32}$/), expiresAt: new Date(LINK_NOW.getTime() + 15 * 60_000) });
    const unconfigured = channelsCaller(setup, setup.ownerId, { configured: false });
    await expect(unconfigured.telegram.createLink()).rejects.toMatchObject({ code: "PRECONDITION_FAILED", message: "telegram_not_configured" });
    expect((await unconfigured.settings.get()).telegram.configured).toBe(false);
  });
  it("disconnects the Telegram and logs it", async () => {
    const setup = await anaBeforeTheDelivery();
    await connect(setup);
    const events: string[] = [];
    const ana = channelsCaller(setup, setup.ownerId, { log: (event) => events.push(event) });
    expect((await ana.settings.get()).telegram).toEqual({ configured: true, linked: true, displayName: "@ana" });
    const view = await ana.telegram.unlink();
    expect(view.telegram).toEqual({ configured: true, linked: false, displayName: null });
    expect(view.channels.telegram).toMatchObject({ enabled: false, available: false });
    expect(await setup.database.select().from(userTelegramLinks)).toEqual([]);
    expect(events).toEqual(["telegram_unlinked"]);
  });
  it("never changes the choices or the connection of another person", async () => {
    const setup = await anaBeforeTheDelivery();
    await connect(setup);
    const bruno = channelsCaller(setup, setup.readerId);
    await bruno.settings.updateChannel({ channel: "email", groups: { failures: true } });
    await bruno.telegram.unlink();
    const view = await channelsCaller(setup, setup.ownerId).settings.get();
    expect(view.channels.email.groups.failures).toBe(false);
    expect(view.telegram.linked).toBe(true);
    await expect(bruno.settings.updateChannel({ channel: "email", userId: setup.ownerId } as never)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(channelsCaller(setup, null).telegram.unlink()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
