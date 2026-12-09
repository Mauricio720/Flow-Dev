DROP TABLE IF EXISTS "telegram_poll_state";
--> statement-breakpoint
DROP TABLE IF EXISTS "telegram_question_messages";
--> statement-breakpoint
DROP TABLE IF EXISTS "telegram_link_codes";
--> statement-breakpoint
DROP TABLE IF EXISTS "user_telegram_links";
--> statement-breakpoint
DROP TABLE IF EXISTS "notification_inbox";
--> statement-breakpoint
DELETE FROM "notification_deliveries" WHERE "channel" = 'telegram';
--> statement-breakpoint
ALTER TABLE "notification_deliveries" DROP CONSTRAINT "notification_deliveries_channel_occurrence_unique";
--> statement-breakpoint
ALTER TABLE "notification_deliveries" DROP CONSTRAINT "notification_deliveries_channel_check";
--> statement-breakpoint
ALTER TABLE "notification_deliveries" DROP COLUMN "channel";
--> statement-breakpoint
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_occurrence_key_key" UNIQUE ("occurrence_key");
--> statement-breakpoint
DROP TABLE IF EXISTS "user_notification_channels";
