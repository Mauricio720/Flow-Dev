import "server-only";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth/session";
import { NOTIFICATIONS_PATH, isNotificationToken, notificationConfirmPath } from "@/lib/navigation/notificationRoutes";
import { signInRequiredPath } from "@/lib/navigation/projectRoutes";
import { TRPC_BAD_REQUEST, TRPC_UNAUTHORIZED } from "@/lib/projects/contract";
import { trpcCode } from "@/lib/trpc/error";
import { getServerCaller } from "@/lib/trpc/server";

export type ConfirmOutcome = { kind: "confirmed"; email: string | null } | { kind: "invalid" };

export async function confirmNotificationEmail(token: string | undefined): Promise<ConfirmOutcome> {
  const returnPath = isNotificationToken(token) ? notificationConfirmPath(token) : NOTIFICATIONS_PATH;
  if (!(await getAuthSession())) redirect(signInRequiredPath(returnPath));
  if (!isNotificationToken(token)) return { kind: "invalid" };
  try {
    const settings = await (await getServerCaller()).notifications.settings.confirm({ token });
    return { kind: "confirmed", email: settings.email };
  } catch (error) {
    if (trpcCode(error) === TRPC_UNAUTHORIZED) redirect(signInRequiredPath(returnPath));
    if (trpcCode(error) === TRPC_BAD_REQUEST) return { kind: "invalid" };
    throw error;
  }
}
