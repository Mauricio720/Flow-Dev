"use client";

import { useEffect } from "react";

export const SETTLE_POLL_MS = 3_000;
export const SETTLE_WINDOW_MS = 45_000;

export function useSettlePolling(wanted: boolean, windowKey: string, read: () => Promise<void>) {
  useEffect(() => {
    if (!wanted) return;
    const timer = setInterval(() => void read(), SETTLE_POLL_MS);
    const stop = setTimeout(() => clearInterval(timer), SETTLE_WINDOW_MS);
    return () => {
      clearInterval(timer);
      clearTimeout(stop);
    };
  }, [wanted, windowKey, read]);
}
