"use client";

import { useEffect, useEffectEvent } from "react";
import { claimAlert, NO_ITEM_MARK } from "../alerts/alertedMark";
import { showNativeNotification } from "../alerts/nativeNotification";
import { isTabFocused } from "../alerts/tabFocus";
import type { UnreadAlerts, UnreadLatest } from "../types";
import { useNotificationAlertClick } from "./useNotificationAlertClick";
import { useRemoteAlert } from "./useRemoteAlert";
import { useSessionUserId } from "./useSessionUserId";
import { useTabAlertDevices } from "./useTabAlertDevices";

type AlertsInput = { unread: number; latest: UnreadLatest | null; alerts: UnreadAlerts; refresh?: () => void };

export function useNotificationAlerts({ unread, latest, alerts, refresh }: AlertsInput) {
  const { sound, highlight } = useTabAlertDevices();
  const userId = useSessionUserId(latest);
  const openFromAlert = useNotificationAlertClick(refresh);
  const highlightTab = () => {
    const wanted = alerts.appEnabled && alerts.highlight && !isTabFocused();
    if (wanted) highlight.start(unread);
    return wanted;
  };
  const alertItem = useEffectEvent(async (owner: string, item: UnreadLatest | null) => {
    const claimed = await claimAlert(owner, item?.createdAt ?? NO_ITEM_MARK);
    if (!claimed || !item) return;
    if (alerts.sound) void sound.play();
    if (highlightTab()) showNativeNotification(item, () => openFromAlert(item));
  });
  useEffect(() => {
    if (userId && alerts.appEnabled) void alertItem(userId, latest);
  }, [userId, latest, alerts.appEnabled]);
  useEffect(() => highlight.setUnread(unread), [highlight, unread]);
  useRemoteAlert(userId, () => {
    refresh?.();
    highlightTab();
  });
}
