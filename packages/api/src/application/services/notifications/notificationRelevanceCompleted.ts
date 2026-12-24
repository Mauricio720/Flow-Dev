import type { NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationRelevanceDao } from "../../database/dao/notificationRelevanceDao";

export async function completedEventIsRelevant(dao: NotificationRelevanceDao, delivery: NotificationDelivery) {
  if (delivery.kind === "EV-06" || delivery.kind === "EV-07" || delivery.kind === "EV-08" || delivery.kind === "EV-09" || delivery.kind === "EV-10" || delivery.kind === "EV-11" || delivery.kind === "EV-17" || delivery.kind === "EV-22" || delivery.kind === "EV-23" || delivery.kind === "EV-25") return dao.isStillRelevant(delivery);
  return null;
}
