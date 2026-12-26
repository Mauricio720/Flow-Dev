import type { NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationRelevanceDao } from "../../database/dao/notificationRelevanceDao";

export async function waitingEventIsRelevant(dao: NotificationRelevanceDao, delivery: NotificationDelivery) {
  if (delivery.kind === "EV-01" || delivery.kind === "EV-02" || delivery.kind === "EV-03" || delivery.kind === "EV-04" || delivery.kind === "EV-05" || delivery.kind === "EV-18" || delivery.kind === "EV-24" || delivery.kind === "EV-26" || delivery.kind === "EV-29") return dao.isStillRelevant(delivery);
  return null;
}
