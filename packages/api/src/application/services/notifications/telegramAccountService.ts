import type { TelegramLinksDao } from "../../database/dao/telegramLinksDao";
import { NotificationSettingsError } from "./notificationSettingsError";
import type { createTelegramLinkService } from "./telegramLinkService";

type Input = { linkService: Pick<ReturnType<typeof createTelegramLinkService>, "createLink" | "unlink">; links: Pick<TelegramLinksDao, "findByUser">; configured: boolean; log: (event: string) => void };

export function createTelegramAccountService({ linkService, links, configured, log }: Input) {
  return {
    createLink: async (userId: string) => {
      if (!configured) throw new NotificationSettingsError("telegram_not_configured");
      return linkService.createLink(userId);
    },
    unlink: async (userId: string) => {
      const link = await links.findByUser(userId);
      await linkService.unlink(userId);
      if (link) log("telegram_unlinked");
    },
  };
}

export type TelegramAccountService = ReturnType<typeof createTelegramAccountService>;
