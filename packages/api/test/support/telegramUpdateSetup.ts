import { createNotificationChannelPreferences } from "../../src/application/services/notifications/notificationChannelPreferences";
import { createTelegramLinkService } from "../../src/application/services/notifications/telegramLinkService";
import { createTelegramUpdateHandler } from "../../src/application/services/notifications/telegramUpdateHandler";
import { createTelegramUpdateLoop } from "../../src/application/services/notifications/telegramUpdateLoop";
import { DrizzleNotificationChannelsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationDeliveryDao } from "../../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleTelegramLinkCodesDao } from "../../src/infra/database/dao/notifications/drizzleTelegramLinkCodesDao";
import { DrizzleTelegramLinksDao } from "../../src/infra/database/dao/notifications/drizzleTelegramLinksDao";
import { DrizzleTelegramPollStateDao } from "../../src/infra/database/dao/notifications/drizzleTelegramPollStateDao";
import { TelegramBotClient } from "../../src/infra/notifications/telegramBotClient";
import type { start } from "../../../apps/web/e2e/fakeTelegram/fakeTelegramServer";
import { publishedTask, seedReview } from "../planning-support";

export async function telegramUpdateSetup(fake: Awaited<ReturnType<typeof start>>, log: (event: string, fields?: Record<string, string | null>) => void, clock?: () => Date) {
  const setup = await publishedTask();
  await seedReview(setup);
  const channelRows = new DrizzleNotificationChannelsDao(setup.database);
  const links = new DrizzleTelegramLinksDao(setup.database);
  const client = new TelegramBotClient({ token: "test-token", username: "flow_bot", apiUrl: fake.url });
  const service = createTelegramLinkService({ codes: new DrizzleTelegramLinkCodesDao(setup.database), links, channels: createNotificationChannelPreferences({ channels: channelRows }), deliveries: new DrizzleNotificationDeliveryDao(setup.database), username: "flow_bot", ...(clock ? { clock } : {}) });
  const handler = createTelegramUpdateHandler({ links, service, client, log });
  const loop = createTelegramUpdateLoop({ client, state: new DrizzleTelegramPollStateDao(setup.database), handler, log, ...(clock ? { clock } : {}) });
  return { ...setup, links, client, service, loop, pollState: new DrizzleTelegramPollStateDao(setup.database) };
}
