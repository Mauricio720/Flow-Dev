"use client";

import { useEffect, useEffectEvent } from "react";
import { isRemoteAlert } from "../alerts/alertedMark";

export function useRemoteAlert(userId: string | null, onRemoteAlert: () => void) {
  const handle = useEffectEvent((event: StorageEvent) => {
    if (userId && isRemoteAlert(event, userId)) onRemoteAlert();
  });
  useEffect(() => {
    const listen = (event: StorageEvent) => handle(event);
    window.addEventListener("storage", listen);
    return () => window.removeEventListener("storage", listen);
  }, []);
}
