export type NotificationAlerts = { sound: boolean; highlight: boolean };
export type NotificationAlertsUpdate = Partial<NotificationAlerts>;

export interface NotificationAlertsDao {
  read(userId: string): Promise<NotificationAlerts>;
  update(userId: string, values: NotificationAlertsUpdate, updatedAt: Date): Promise<NotificationAlerts>;
}
