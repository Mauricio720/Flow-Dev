import type { Metadata } from "next";
import { NotificationUnsubscribe } from "@/features/notifications/components/NotificationUnsubscribe";

export const metadata: Metadata = { title: "Desativar e-mails · Flow Dev" };

export default async function NotificationUnsubscribeRoute({ searchParams }: PageProps<"/notifications/unsubscribe">) {
  const params = await searchParams;
  return <NotificationUnsubscribe token={typeof params.token === "string" ? params.token : null} />;
}
