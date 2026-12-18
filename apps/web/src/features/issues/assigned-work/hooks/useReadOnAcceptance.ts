"use client";

import { useEffect } from "react";

export function useReadOnAcceptance(accepted: boolean, read: () => Promise<void>, activityKey: string) {
  useEffect(() => {
    if (!accepted) return;
    const load = async () => { await read(); };
    void load();
  }, [accepted, read, activityKey]);
}
