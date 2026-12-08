"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/client";
import type { InboxItem } from "../types";

type InboxListState = { phase: "loading" | "ready" | "failed"; items: InboxItem[]; nextCursor: string | null; loadedAt: number };
const INITIAL_STATE: InboxListState = { phase: "loading", items: [], nextCursor: null, loadedAt: 0 };

export function useInboxList() {
  const [list, setList] = useState(INITIAL_STATE);
  async function load(cursor?: string) {
    if (!cursor) setList(INITIAL_STATE);
    try {
      const page = await trpc.notifications.inbox.list.query(cursor ? { cursor } : {});
      setList((current) => ({ phase: "ready", items: cursor ? [...current.items, ...page.items] : page.items, nextCursor: page.nextCursor, loadedAt: Date.now() }));
    } catch {
      setList((current) => ({ ...current, phase: "failed" }));
    }
  }
  function markShownAsRead(ids: string[]) {
    const readAt = new Date().toISOString();
    setList((current) => ({ ...current, items: current.items.map((item) => ids.includes(item.id) ? { ...item, readAt: item.readAt ?? readAt } : item) }));
  }
  return { list, load, markShownAsRead };
}
