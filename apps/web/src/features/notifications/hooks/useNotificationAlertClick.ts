"use client";

import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc/client";
import type { UnreadLatest } from "../types";

export function useNotificationAlertClick(refresh?: () => void) {
  const router = useRouter();
  return (item: UnreadLatest) => {
    window.focus();
    void trpc.notifications.inbox.markRead.mutate({ id: item.id }).then(() => refresh?.()).catch(() => null);
    router.push(item.workPath);
  };
}
