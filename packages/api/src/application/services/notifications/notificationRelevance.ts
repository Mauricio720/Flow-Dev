import type { NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationRelevanceDao } from "../../database/dao/notificationRelevanceDao";
import { waitingEventIsRelevant } from "./notificationRelevanceWaiting";
import { completedEventIsRelevant } from "./notificationRelevanceCompleted";
import { failureEventIsRelevant } from "./notificationRelevanceFailures";

export interface NotificationRelevance { isStillRelevant(delivery: NotificationDelivery): Promise<boolean> }

export function createNotificationRelevance(dao: NotificationRelevanceDao): NotificationRelevance {
  return { isStillRelevant: async (delivery) => (await waitingEventIsRelevant(dao, delivery)) ?? (await completedEventIsRelevant(dao, delivery)) ?? (await failureEventIsRelevant(dao, delivery)) ?? false };
}
