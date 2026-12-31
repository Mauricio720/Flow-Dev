"use client";

import { useRef } from "react";
import { mapClient, type MapSendInput } from "../mapClient";
import { useExclusiveRun } from "./useExclusiveRun";

export type MapMessageDraft = Pick<MapSendInput, "message" | "levelId" | "selected">;

export function useChatActions(projectId: string, reload: () => Promise<void>) {
  const { busy, error, run } = useExclusiveRun(reload);
  const pending = useRef<{ fingerprint: string; key: string } | null>(null);
  const readingKey = useRef<string | null>(null);
  function send(draft: MapMessageDraft) {
    const fingerprint = JSON.stringify(draft);
    if (pending.current?.fingerprint !== fingerprint) pending.current = { fingerprint, key: crypto.randomUUID() };
    const requestKey = pending.current.key;
    return run(async () => {
      await mapClient.send({ projectId, requestKey, ...draft });
      pending.current = null;
    });
  }
  function startReading() {
    readingKey.current ??= crypto.randomUUID();
    const requestKey = readingKey.current;
    return run(async () => {
      await mapClient.startReading(projectId, requestKey);
      readingKey.current = null;
    });
  }
  const cancel = (requestId: string) => run(() => mapClient.cancel(projectId, requestId));
  const retry = (requestId: string) => run(() => mapClient.retry(projectId, requestId));
  return { busy, error, send, startReading, cancel, retry };
}
