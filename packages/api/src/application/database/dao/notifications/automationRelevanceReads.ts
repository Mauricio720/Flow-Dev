import type { NotificationDelivery } from "../notificationDeliveryDao";

export interface AutomationRelevanceReads {
  pauseIsCurrent(delivery: NotificationDelivery): Promise<boolean>;
}
