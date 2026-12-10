"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { trpc } from "@/lib/trpc/client";
import type { InboxItem } from "../types";
import { useInboxList } from "./useInboxList";
import { useNotificationAlerts } from "./useNotificationAlerts";
import { useUnreadCount } from "./useUnreadCount";

export function useNotificationInbox() {
  const router = useRouter();
  const count = useUnreadCount();
  useNotificationAlerts(count);
  const inbox = useInboxList();
  const [open, setOpen] = useState(false);
  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) return;
    void inbox.load();
    void count.refresh();
  }
  async function openItem(item: InboxItem) {
    setOpen(false);
    await trpc.notifications.inbox.markRead.mutate({ id: item.id }).catch(() => null);
    void count.refresh();
    router.push(item.workPath);
  }
  async function markAll() {
    const marked = await trpc.notifications.inbox.markAllRead.mutate().catch(() => null);
    if (!marked) return;
    inbox.markShownAsRead(inbox.list.items.map((item) => item.id));
    count.setUnread(0);
  }
  const loadMore = () => inbox.load(inbox.list.nextCursor ?? undefined);
  return { open, changeOpen, unread: count.unread, list: inbox.list, openItem, markAll, loadMore };
}

export type NotificationInbox = ReturnType<typeof useNotificationInbox>;
