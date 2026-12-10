import { act, renderHook } from "@testing-library/react";
import { vi } from "vitest";
import { authClient } from "@/lib/auth/client";
import { trpc } from "@/lib/trpc/client";
import type { UnreadAlerts, UnreadLatest, UnreadSummary } from "../types";
import { installNotification, installSound, installStorageBroadcast, installTabLocks } from "./notificationBrowserTestDoubles";
import { useNotificationAlerts } from "./useNotificationAlerts";
import { INBOX_POLL_INTERVAL_MS, useUnreadCount } from "./useUnreadCount";

export const unreadCount = vi.mocked(trpc.notifications.inbox.unreadCount.query);

export function latestOf(changes: Partial<UnreadLatest> = {}): UnreadLatest {
  return { id: "item-new", createdAt: "2026-12-10T12:00:00.000Z", issueNumber: 41, issueTitle: "Exportar relatório", subject: "o agente fez uma pergunta", workPath: "/projects/p1/work/t1", ...changes };
}

export const OLD_ITEM = latestOf({ id: "item-old", createdAt: "2026-12-10T11:00:00.000Z" });

export function summaryOf(latest: UnreadLatest | null, count = 1, alerts: Partial<UnreadAlerts> = {}): UnreadSummary {
  return { count, latest, alerts: { sound: true, highlight: true, appEnabled: true, ...alerts } };
}

export function installBrowser({ permission = "granted" as NotificationPermission, focused = false } = {}) {
  vi.useFakeTimers();
  document.title = "Flow Dev";
  vi.spyOn(document, "hasFocus").mockReturnValue(focused);
  vi.mocked(authClient.getSession).mockResolvedValue({ data: { user: { id: "user-1" } } } as never);
  installTabLocks();
  installStorageBroadcast();
  return { notifications: installNotification(permission), sounds: installSound() };
}

export const settle = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

export const nextPoll = () => settle(INBOX_POLL_INTERVAL_MS);

export async function openTab() {
  const tab = renderHook(() => {
    const count = useUnreadCount();
    useNotificationAlerts(count);
    return count;
  });
  await settle();
  return tab;
}
