import type { NotificationAlertsDao, NotificationAlertsUpdate } from "../../database/dao/notificationAlertsDao";

export function createNotificationAlertPreferences(input: { alerts: NotificationAlertsDao; clock?: () => Date }) {
  const clock = input.clock ?? (() => new Date());
  return {
    get: (userId: string) => input.alerts.read(userId),
    update: (userId: string, values: NotificationAlertsUpdate) => input.alerts.update(userId, values, clock()),
  };
}

export type NotificationAlertPreferences = ReturnType<typeof createNotificationAlertPreferences>;
