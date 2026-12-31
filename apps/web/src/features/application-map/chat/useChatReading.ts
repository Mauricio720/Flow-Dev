"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import { mapClient } from "../mapClient";
import type { MapChatRead } from "../mapContract";
import { useSettledAnnouncement } from "./useSettledAnnouncement";

const ACTIVE_INTERVAL_MS = 2_000;
const IDLE_INTERVAL_MS = 10_000;

export function useChatReading(projectId: string, onSettled: () => void) {
  const [chat, setChat] = useState<MapChatRead | null>(null);
  const [failed, setFailed] = useState(false);
  const order = useRef({ sent: 0, applied: 0 });
  const { announced, observe } = useSettledAnnouncement(onSettled);
  function apply(next: MapChatRead) {
    setChat(next);
    setFailed(false);
    observe(next);
  }
  async function reload() {
    const current = ++order.current.sent;
    try {
      const next = await mapClient.chat(projectId);
      if (current < order.current.applied) return;
      order.current.applied = current;
      apply(next);
    } catch {
      setFailed(true);
    }
  }
  const readOnMount = useEffectEvent(() => void reload());
  useEffect(() => queueMicrotask(() => readOnMount()), [projectId]);
  usePolling(() => void reload(), chat?.active ? ACTIVE_INTERVAL_MS : IDLE_INTERVAL_MS);
  return { chat, failed, announced, reload };
}
