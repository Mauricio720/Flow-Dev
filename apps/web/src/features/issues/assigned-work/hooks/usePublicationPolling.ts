"use client";

import { useEffect } from "react";

export const PUBLICATION_POLL_MS = 3_000;

export function usePublicationPolling(polling: boolean, read: () => Promise<void>) {
  useEffect(() => {
    if (!polling) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      timer = setTimeout(async () => {
        await read();
        if (active) schedule();
      }, PUBLICATION_POLL_MS);
    };
    schedule();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [polling, read]);
}
