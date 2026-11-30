import type { Metadata } from "next";
import { NotificationConfirmResult } from "@/features/notifications/components/NotificationConfirmResult";
import { confirmNotificationEmail } from "@/features/notifications/server/confirmNotificationEmail";

export const metadata: Metadata = { title: "Confirmar e-mail · Flow Dev" };

export default async function NotificationConfirmRoute({ searchParams }: PageProps<"/settings/notifications/confirm">) {
  const params = await searchParams;
  const outcome = await confirmNotificationEmail(typeof params.token === "string" ? params.token : undefined);
  return <NotificationConfirmResult valid={outcome.kind === "confirmed"} confirmedEmail={outcome.kind === "confirmed" ? outcome.email : null} />;
}
