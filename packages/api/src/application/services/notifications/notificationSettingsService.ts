import type { NotificationDeliveryDao } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsDao, NotificationSettingsRow } from "../../database/dao/notificationSettingsDao";
import { normalizeNotificationEmail } from "./notificationEmailAddress";
import { queueConfirmation, confirmAddress } from "./notificationConfirmation";
import { generateNotificationNonce, hashNotificationToken } from "./notificationTokens";

export type NotificationSettingsView = { configured: boolean; state: "none" | "pending" | "confirmed"; email: string | null; pendingEmail: string | null; enabled: boolean; groups: { waiting: boolean; completed: boolean; failures: boolean }; lastFailureAt: Date | null };
export class NotificationSettingsError extends Error {
  constructor(readonly reason: "not_configured" | "invalid_email" | "too_many_requests" | "no_pending" | "invalid_link") { super(reason); }
}
type ServiceInput = { settings: NotificationSettingsDao; deliveries: NotificationDeliveryDao; clock?: () => Date; generateNonce?: () => string; tokenSecret: string; configured: boolean };

export function createNotificationSettingsService(input: ServiceInput) {
  const clock = input.clock ?? (() => new Date());
  const confirmation = { settings: input.settings, deliveries: input.deliveries, clock, generateNonce: input.generateNonce ?? generateNotificationNonce, tokenSecret: input.tokenSecret };
  return {
    get: async (userId: string) => toView(await input.settings.get(userId), input.configured),
    saveEmail: async (userId: string, rawEmail: string) => {
      if (!input.configured) throw new NotificationSettingsError("not_configured");
      const email = normalizeNotificationEmail(rawEmail);
      if (!email) throw new NotificationSettingsError("invalid_email");
      await requestConfirmation(confirmation, userId, email);
      return toView(await input.settings.get(userId), input.configured);
    },
    resendConfirmation: async (userId: string) => {
      if (!input.configured) throw new NotificationSettingsError("not_configured");
      const existing = await input.settings.get(userId);
      if (!existing?.pendingEmail) throw new NotificationSettingsError("no_pending");
      await requestConfirmation(confirmation, userId, existing.pendingEmail);
      return toView(await input.settings.get(userId), input.configured);
    },
    confirm: async (userId: string, token: string) => {
      if (!await confirmAddress(input.settings, userId, token, clock())) throw new NotificationSettingsError("invalid_link");
      return toView(await input.settings.get(userId), input.configured);
    },
    update: async (userId: string, switches: { enabled?: boolean; groups?: { waiting?: boolean; completed?: boolean; failures?: boolean } }) => {
      await input.settings.updateSwitches({ userId, enabled: switches.enabled, waitingEnabled: switches.groups?.waiting, completedEnabled: switches.groups?.completed, failuresEnabled: switches.groups?.failures, at: clock() });
      return toView(await input.settings.get(userId), input.configured);
    },
    unsubscribe: async (token: string) => {
      const row = await input.settings.findByUnsubscribeHash(hashNotificationToken(token));
      if (!row) throw new NotificationSettingsError("invalid_link");
      await input.settings.updateSwitches({ userId: row.userId, enabled: false, at: clock() });
      return { done: true as const };
    },
  };
}

async function requestConfirmation(confirmation: Parameters<typeof queueConfirmation>[0], userId: string, email: string) {
  try { await queueConfirmation(confirmation, userId, email); }
  catch (error) { if (error instanceof Error && error.message === "too_many_requests") throw new NotificationSettingsError("too_many_requests"); throw error; }
}

function toView(row: NotificationSettingsRow | null, configured: boolean): NotificationSettingsView {
  return { configured, state: !row?.email && !row?.pendingEmail ? "none" : row.pendingEmail ? "pending" : "confirmed", email: row?.email ?? null, pendingEmail: row?.pendingEmail ?? null, enabled: row?.enabled ?? true, groups: { waiting: row?.waitingEnabled ?? true, completed: row?.completedEnabled ?? true, failures: row?.failuresEnabled ?? true }, lastFailureAt: row?.lastFailureAt ?? null };
}
