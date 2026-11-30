import { NotificationSettingsController, mapNotificationSettingsError } from "../controllers/notificationSettingsController";
import { createProductionNotificationSettingsController } from "../infra/notificationComposition";
import { notificationEmailInputSchema, notificationSettingsUpdateInputSchema, notificationTokenInputSchema } from "../schemas/notifications";
import { protectedProcedure, publicProcedure, router } from "../trpc";
import { lazyController } from "./lazyController";

export function createNotificationsRouter(controller?: NotificationSettingsController) {
  const getController = lazyController(controller, createProductionNotificationSettingsController);
  return router({
    settings: router({
      get: protectedProcedure.query(({ ctx }) => getController().get(ctx.principal).catch(mapNotificationSettingsError)),
      saveEmail: protectedProcedure.input(notificationEmailInputSchema).mutation(({ ctx, input }) => getController().saveEmail(ctx.principal, input).catch(mapNotificationSettingsError)),
      resendConfirmation: protectedProcedure.mutation(({ ctx }) => getController().resendConfirmation(ctx.principal).catch(mapNotificationSettingsError)),
      confirm: protectedProcedure.input(notificationTokenInputSchema).mutation(({ ctx, input }) => getController().confirm(ctx.principal, input).catch(mapNotificationSettingsError)),
      update: protectedProcedure.input(notificationSettingsUpdateInputSchema).mutation(({ ctx, input }) => getController().update(ctx.principal, input).catch(mapNotificationSettingsError)),
    }),
    unsubscribe: publicProcedure.input(notificationTokenInputSchema).mutation(({ input }) => getController().unsubscribe(input).catch(mapNotificationSettingsError)),
  });
}

export const notificationsRouter = createNotificationsRouter();
