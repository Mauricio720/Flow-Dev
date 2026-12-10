"use client";

import { useCallback, useEffect, useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import { trpc } from "@/lib/trpc/client";
import type { UnreadSummary } from "../types";

export const INBOX_POLL_INTERVAL_MS = 15_000;

const INITIAL_SUMMARY: UnreadSummary = { count: 0, latest: null, alerts: { sound: false, highlight: false, appEnabled: false } };

export function useUnreadCount() {
  const [summary, setSummary] = useState(INITIAL_SUMMARY);
  const refresh = useCallback(async () => {
    try {
      const { count, latest, alerts } = await trpc.notifications.inbox.unreadCount.query();
      setSummary({ count, latest, alerts });
    } catch {
      return;
    }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);
  usePolling(() => void refresh(), INBOX_POLL_INTERVAL_MS, { whenHidden: true });
  const setUnread = (count: number) => setSummary((current) => ({ ...current, count }));
  return { unread: summary.count, latest: summary.latest, alerts: summary.alerts, setUnread, refresh };
}
