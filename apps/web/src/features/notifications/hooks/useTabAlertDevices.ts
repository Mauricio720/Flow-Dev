"use client";

import { useEffect, useState } from "react";
import { createAlertSound } from "../alerts/alertSound";
import { createTabHighlight, type TabHighlight } from "../alerts/tabHighlight";

const UNLOCK_EVENTS = ["pointerdown", "keydown"] as const;
const VISIBLE_STATE = "visible";

export function useTabAlertDevices() {
  const [devices] = useState(() => ({ sound: createAlertSound(), highlight: createTabHighlight() }));
  useRestoreOnFocus(devices.highlight);
  useEffect(() => {
    const unlock = () => void devices.sound.unlock();
    UNLOCK_EVENTS.forEach((name) => window.addEventListener(name, unlock, { once: true }));
    return () => {
      UNLOCK_EVENTS.forEach((name) => window.removeEventListener(name, unlock));
      devices.highlight.stop();
      devices.sound.dispose();
    };
  }, [devices]);
  return devices;
}

function useRestoreOnFocus(highlight: TabHighlight) {
  useEffect(() => {
    const restore = () => {
      if (document.visibilityState === VISIBLE_STATE) highlight.stop();
    };
    window.addEventListener("focus", restore);
    document.addEventListener("visibilitychange", restore);
    return () => {
      window.removeEventListener("focus", restore);
      document.removeEventListener("visibilitychange", restore);
    };
  }, [highlight]);
}
