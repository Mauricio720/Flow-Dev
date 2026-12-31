"use client";

import { useChatActions } from "./useChatActions";
import { useChatReading } from "./useChatReading";

export function useMapChat(projectId: string, onSettled: () => void = () => {}) {
  const reading = useChatReading(projectId, onSettled);
  const actions = useChatActions(projectId, reading.reload);
  return { ...reading, ...actions };
}

export type MapChatState = ReturnType<typeof useMapChat>;
