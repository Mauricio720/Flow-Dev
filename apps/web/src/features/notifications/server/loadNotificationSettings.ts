import "server-only";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth/session";
import { NOTIFICATIONS_PATH } from "@/lib/navigation/notificationRoutes";
import { expiredSessionPath } from "@/lib/navigation/projectRoutes";
import { TRPC_UNAUTHORIZED } from "@/lib/projects/contract";
import { trpcCode } from "@/lib/trpc/error";
import { getServerCaller } from "@/lib/trpc/server";
import { toNotificationSettings } from "../types";

export async function loadNotificationSettings() {
  if (!(await getAuthSession())) redirect(expiredSessionPath(NOTIFICATIONS_PATH));
  try {
    return toNotificationSettings(await (await getServerCaller()).notifications.settings.get());
  } catch (error) {
    if (trpcCode(error) === TRPC_UNAUTHORIZED) redirect(expiredSessionPath(NOTIFICATIONS_PATH));
    throw error;
  }
}
