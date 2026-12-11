"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

export type BrowserPermission = NotificationPermission | "unsupported";

export function useBrowserNotificationPermission() {
  const permission = useSyncExternalStore<BrowserPermission | null>(subscribe, readPermission, () => null);
  return { permission, request };
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("focus", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("focus", onChange);
  };
}

function readPermission(): BrowserPermission {
  if (typeof Notification === "undefined" || window.isSecureContext === false) return "unsupported";
  return Notification.permission;
}

async function request() {
  await Notification.requestPermission();
  listeners.forEach((notify) => notify());
}
