"use client";

import { useState } from "react";
import { latestRequest } from "../chat/chatOutcome";
import type { MapChatRead } from "../mapContract";

export function useFollowedRequest(chat: MapChatRead | null) {
  const [known, setKnown] = useState<{ id: string | null } | null>(null);
  const latest = latestRequest(chat);
  if (chat && !known) setKnown({ id: chat.active ? null : latest?.id ?? null });
  return known && latest && latest.id !== known.id ? latest.id : null;
}

export function followedChat(chat: MapChatRead | null, requestId: string | null): MapChatRead | null {
  if (!chat) return null;
  const belongs = (id: string | null) => id !== null && id === requestId;
  return { ...chat, messages: chat.messages.filter((message) => belongs(message.requestId)), requests: chat.requests.filter((request) => belongs(request.id)) };
}
