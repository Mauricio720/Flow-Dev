import { boolean, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "../schema";

export const userNotificationAlerts = pgTable("user_notification_alerts", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  soundEnabled: boolean("sound_enabled").default(true).notNull(),
  highlightEnabled: boolean("highlight_enabled").default(true).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
