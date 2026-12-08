import { InboxMaintenance } from "../application/services/notifications/inboxMaintenance";
import { createNotificationInboxService } from "../application/services/notifications/inboxService";
import { createNotificationRelevance } from "../application/services/notifications/notificationRelevance";
import { NotificationInboxController } from "../controllers/notificationInboxController";
import { requireDatabase, type Database } from "./database/client";
import { DrizzleNotificationInboxDao } from "./database/dao/notifications/drizzleNotificationInboxDao";
import { DrizzleNotificationInboxMaintenanceDao } from "./database/dao/notifications/drizzleNotificationInboxMaintenanceDao";
import { DrizzleNotificationRelevanceDao } from "./database/dao/notifications/drizzleNotificationRelevanceDao";

export function createProductionNotificationInboxController() {
  return new NotificationInboxController(createNotificationInboxService({ inbox: new DrizzleNotificationInboxDao(requireDatabase()) }));
}

export function createInboxMaintenance(database: Database = requireDatabase()) {
  return new InboxMaintenance({ inbox: new DrizzleNotificationInboxMaintenanceDao(database), relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(database)) });
}
