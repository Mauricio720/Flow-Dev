import type { NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationRelevanceDao } from "../../database/dao/notificationRelevanceDao";

export async function failureEventIsRelevant(dao: NotificationRelevanceDao, delivery: NotificationDelivery) {
  if (delivery.kind === "EV-12" || delivery.kind === "EV-13" || delivery.kind === "EV-14" || delivery.kind === "EV-15" || delivery.kind === "EV-16") return dao.isStillRelevant(delivery);
  return null;
}
