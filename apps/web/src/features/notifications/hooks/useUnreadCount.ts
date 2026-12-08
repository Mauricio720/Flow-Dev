"use client";

import { useCallback, useEffect, useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import { trpc } from "@/lib/trpc/client";

export const INBOX_POLL_INTERVAL_MS = 15_000;

export function useUnreadCount() {
  const [unread, setUnread] = useState(0);
  const refresh = useCallback(async () => {
    try {
      const { count } = await trpc.notifications.inbox.unreadCount.query();
      setUnread(count);
    } catch {
      return;
    }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);
  usePolling(() => void refresh(), INBOX_POLL_INTERVAL_MS);
  return { unread, setUnread, refresh };
}
