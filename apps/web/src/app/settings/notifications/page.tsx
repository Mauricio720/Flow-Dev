import type { Metadata } from "next";
import { NotificationsPage } from "@/features/notifications/components/NotificationsPage";
import { loadNotificationSettings } from "@/features/notifications/server/loadNotificationSettings";

export const metadata: Metadata = { title: "Notificações · Flow Dev" };

export default async function NotificationsRoute() {
  return <NotificationsPage initial={await loadNotificationSettings()} />;
}
