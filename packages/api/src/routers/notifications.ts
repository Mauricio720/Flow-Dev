import { NotificationSettingsController, mapNotificationSettingsError } from "../controllers/notificationSettingsController";
import type { NotificationInboxController } from "../controllers/notificationInboxController";
import type { NotificationTelegramController } from "../controllers/notificationTelegramController";
import { createProductionNotificationSettingsController, createProductionNotificationTelegramController } from "../infra/notificationSettingsComposition";
import { createProductionNotificationInboxController } from "../infra/notificationInboxComposition";
import { notificationEmailInputSchema, notificationInboxItemInputSchema, notificationInboxListInputSchema, notificationChannelUpdateInputSchema, notificationAlertUpdateInputSchema, notificationTokenInputSchema } from "../schemas/notifications";
import { protectedProcedure, publicProcedure, router } from "../trpc";
import { lazyController } from "./lazyController";

export function createNotificationsRouter(controller?: NotificationSettingsController, inboxController?: NotificationInboxController, telegramController?: NotificationTelegramController) {
  const getController = lazyController(controller, createProductionNotificationSettingsController);
  const getInbox = lazyController(inboxController, createProductionNotificationInboxController);
  const getTelegram = lazyController(telegramController, createProductionNotificationTelegramController);
  return router({
    settings: router({
      get: protectedProcedure.query(({ ctx }) => getController().get(ctx.principal).catch(mapNotificationSettingsError)),
      saveEmail: protectedProcedure.input(notificationEmailInputSchema).mutation(({ ctx, input }) => getController().saveEmail(ctx.principal, input).catch(mapNotificationSettingsError)),
      resendConfirmation: protectedProcedure.mutation(({ ctx }) => getController().resendConfirmation(ctx.principal).catch(mapNotificationSettingsError)),
      confirm: protectedProcedure.input(notificationTokenInputSchema).mutation(({ ctx, input }) => getController().confirm(ctx.principal, input).catch(mapNotificationSettingsError)),
      updateChannel: protectedProcedure.input(notificationChannelUpdateInputSchema).mutation(({ ctx, input }) => getController().updateChannel(ctx.principal, input).catch(mapNotificationSettingsError)),
      updateAlerts: protectedProcedure.input(notificationAlertUpdateInputSchema).mutation(({ ctx, input }) => getController().updateAlerts(ctx.principal, input).catch(mapNotificationSettingsError)),
    }),
    telegram: router({
      createLink: protectedProcedure.mutation(({ ctx }) => getTelegram().createLink(ctx.principal).catch(mapNotificationSettingsError)),
      unlink: protectedProcedure.mutation(({ ctx }) => getTelegram().unlink(ctx.principal).catch(mapNotificationSettingsError)),
    }),
    inbox: router({
      unreadCount: protectedProcedure.query(({ ctx }) => getInbox().unreadCount(ctx.principal)),
      list: protectedProcedure.input(notificationInboxListInputSchema).query(({ ctx, input }) => getInbox().list(ctx.principal, input)),
      markRead: protectedProcedure.input(notificationInboxItemInputSchema).mutation(({ ctx, input }) => getInbox().markRead(ctx.principal, input)),
      markAllRead: protectedProcedure.mutation(({ ctx }) => getInbox().markAllRead(ctx.principal)),
    }),
    unsubscribe: publicProcedure.input(notificationTokenInputSchema).mutation(({ input }) => getController().unsubscribe(input).catch(mapNotificationSettingsError)),
  });
}

export const notificationsRouter = createNotificationsRouter();
