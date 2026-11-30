"use client";

import { useRouter } from "next/navigation";
import { expiredSessionPath } from "@/lib/navigation/projectRoutes";
import { NOTIFICATIONS_PATH } from "@/lib/navigation/notificationRoutes";

export function useNotificationSessionExpiry(returnPath = NOTIFICATIONS_PATH) {
  const router = useRouter();
  return () => router.replace(expiredSessionPath(returnPath));
}
