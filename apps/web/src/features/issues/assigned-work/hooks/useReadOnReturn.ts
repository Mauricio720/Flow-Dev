"use client";

import { useEffect } from "react";

export function useReadOnReturn(enabled: boolean, read: () => Promise<void>) {
  useEffect(() => {
    if (!enabled) return;
    const reread = () => {
      if (document.visibilityState === "visible") void read();
    };
    window.addEventListener("focus", reread);
    document.addEventListener("visibilitychange", reread);
    return () => {
      window.removeEventListener("focus", reread);
      document.removeEventListener("visibilitychange", reread);
    };
  }, [enabled, read]);
}
