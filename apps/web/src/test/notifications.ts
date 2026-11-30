import type { NotificationSettings } from "@/features/notifications/types";

export const NOTIFICATION_TOKEN = "a".repeat(64);

export function settingsOf(changes: Partial<NotificationSettings> = {}): NotificationSettings {
  return { configured: true, state: "none", email: null, pendingEmail: null, enabled: true, groups: { waiting: true, completed: true, failures: true }, lastFailureAt: null, ...changes };
}

export function trpcFailure(reason: string, code = "BAD_REQUEST") {
  return Object.assign(new Error(reason), { data: { code } });
}
