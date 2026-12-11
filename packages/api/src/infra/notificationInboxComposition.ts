import { InboxMaintenance } from "../application/services/notifications/inboxMaintenance";
import { createNotificationInboxService } from "../application/services/notifications/inboxService";
import { createNotificationAlertPreferences } from "../application/services/notifications/notificationAlertPreferences";
import { createNotificationChannelPreferences } from "../application/services/notifications/notificationChannelPreferences";
import { createNotificationRelevance } from "../application/services/notifications/notificationRelevance";
import { NotificationInboxController } from "../controllers/notificationInboxController";
import { requireDatabase, type Database } from "./database/client";
import { DrizzleNotificationInboxDao } from "./database/dao/notifications/drizzleNotificationInboxDao";
import { DrizzleNotificationAlertsDao } from "./database/dao/notifications/drizzleNotificationAlertsDao";
import { DrizzleNotificationChannelsDao } from "./database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationInboxMaintenanceDao } from "./database/dao/notifications/drizzleNotificationInboxMaintenanceDao";
import { DrizzleNotificationRelevanceDao } from "./database/dao/notifications/drizzleNotificationRelevanceDao";

export function createProductionNotificationInboxController() {
  const database = requireDatabase();
  const channels = new DrizzleNotificationChannelsDao(database);
  return new NotificationInboxController(createNotificationInboxService({ inbox: new DrizzleNotificationInboxDao(database), alerts: createNotificationAlertPreferences({ alerts: new DrizzleNotificationAlertsDao(database) }), channels: createNotificationChannelPreferences({ channels }) }));
}

export function createInboxMaintenance(database: Database = requireDatabase()) {
  return new InboxMaintenance({ inbox: new DrizzleNotificationInboxMaintenanceDao(database), relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(database)) });
}
