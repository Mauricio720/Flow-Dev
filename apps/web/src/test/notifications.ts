import type { InboxItem, NotificationSettings } from "@/features/notifications/types";

export const NOTIFICATION_TOKEN = "a".repeat(64);

const ALL_GROUPS = { waiting: true, completed: true, failures: true };

export function settingsOf(changes: Partial<NotificationSettings> = {}): NotificationSettings {
  const top = { configured: true, state: "none" as const, email: null, pendingEmail: null, enabled: true, groups: ALL_GROUPS, alerts: { sound: true, highlight: true }, lastFailureAt: null, ...changes };
  const channels = {
    email: { enabled: top.enabled, groups: top.groups, lastFailureAt: top.lastFailureAt, available: Boolean(top.email) },
    app: { enabled: true, groups: ALL_GROUPS, lastFailureAt: null, available: true },
    telegram: { enabled: false, groups: ALL_GROUPS, lastFailureAt: null, available: false },
  };
  return { ...top, channels: changes.channels ?? channels, telegram: changes.telegram ?? { configured: true, linked: false, displayName: null } };
}

export function connectedTelegram(changes: Partial<NotificationSettings["channels"]["telegram"]> = {}): NotificationSettings {
  const base = settingsOf({ state: "confirmed", email: "ana@exemplo.com" });
  const telegram = { enabled: true, groups: ALL_GROUPS, lastFailureAt: null, available: true, ...changes };
  return { ...base, channels: { ...base.channels, telegram }, telegram: { configured: true, linked: true, displayName: "@ana" } };
}

export function trpcFailure(reason: string, code = "BAD_REQUEST") {
  return Object.assign(new Error(reason), { data: { code } });
}

export function inboxItemOf(changes: Partial<InboxItem> = {}): InboxItem {
  return { id: "item-1", code: "EV-02", subject: "o agente fez uma pergunta", projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", workPath: "/projects/p1/work/t1", createdAt: new Date().toISOString(), readAt: null, resolvedAt: null, ...changes };
}

export function unreadSummaryOf(count: number) {
  return { count, latest: null, alerts: { sound: true, highlight: true, appEnabled: true } };
}
