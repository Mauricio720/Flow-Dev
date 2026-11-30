import type { NotificationDelivery } from "./notificationDeliveryDao";

export interface NotificationRelevanceDao {
  isStillRelevant(delivery: NotificationDelivery): Promise<boolean>;
}
