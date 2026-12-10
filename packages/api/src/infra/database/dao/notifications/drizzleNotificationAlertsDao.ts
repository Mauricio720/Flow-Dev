import { eq } from "drizzle-orm";
import type { NotificationAlerts, NotificationAlertsDao, NotificationAlertsUpdate } from "../../../../application/database/dao/notificationAlertsDao";
import type { Database } from "../../client";
import { userNotificationAlerts } from "../../schema";

export class DrizzleNotificationAlertsDao implements NotificationAlertsDao {
  constructor(private readonly database: Database) {}
  async read(userId: string): Promise<NotificationAlerts> {
    const [row] = await this.database.select().from(userNotificationAlerts).where(eq(userNotificationAlerts.userId, userId));
    return row ? { sound: row.soundEnabled, highlight: row.highlightEnabled } : { sound: true, highlight: true };
  }
  async update(userId: string, values: NotificationAlertsUpdate, updatedAt: Date): Promise<NotificationAlerts> {
    const [row] = await this.database.insert(userNotificationAlerts).values({ userId, soundEnabled: values.sound, highlightEnabled: values.highlight, updatedAt }).onConflictDoUpdate({ target: userNotificationAlerts.userId, set: { ...(values.sound === undefined ? {} : { soundEnabled: values.sound }), ...(values.highlight === undefined ? {} : { highlightEnabled: values.highlight }), updatedAt } }).returning();
    return { sound: row!.soundEnabled, highlight: row!.highlightEnabled };
  }
}
