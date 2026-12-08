CREATE TABLE "user_notification_channels" (
	"user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
	"channel" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"notify_waiting" boolean DEFAULT true NOT NULL,
	"notify_completed" boolean DEFAULT true NOT NULL,
	"notify_failures" boolean DEFAULT true NOT NULL,
	"last_failure_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_notification_channels_pk" PRIMARY KEY("user_id", "channel"),
	CONSTRAINT "user_notification_channels_channel_check" CHECK ("channel" IN ('email','app','telegram'))
);
--> statement-breakpoint
INSERT INTO "user_notification_channels" ("user_id", "channel", "enabled", "notify_waiting", "notify_completed", "notify_failures", "last_failure_at", "updated_at")
SELECT "user_id", 'email', "enabled", "notify_waiting", "notify_completed", "notify_failures", "last_failure_at", "updated_at"
FROM "user_notification_settings";
--> statement-breakpoint
ALTER TABLE "notification_deliveries" ADD COLUMN "channel" text DEFAULT 'email' NOT NULL;
--> statement-breakpoint
ALTER TABLE "notification_deliveries" DROP CONSTRAINT "notification_deliveries_occurrence_key_key";
--> statement-breakpoint
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_channel_check" CHECK ("channel" IN ('email','telegram'));
--> statement-breakpoint
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_channel_occurrence_unique" UNIQUE ("channel", "occurrence_key");
--> statement-breakpoint
CREATE TABLE "notification_inbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
	"task_id" uuid REFERENCES "tasks"("id") ON DELETE CASCADE,
	"project_id" uuid,
	"kind" text NOT NULL,
	"occurrence_key" text NOT NULL,
	"refs" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"content" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "notification_inbox_user_occurrence_unique" UNIQUE ("user_id", "occurrence_key")
);
--> statement-breakpoint
CREATE INDEX "notification_inbox_user_created_idx" ON "notification_inbox" USING btree ("user_id", "created_at" DESC);
--> statement-breakpoint
CREATE INDEX "notification_inbox_unread_idx" ON "notification_inbox" USING btree ("user_id") WHERE "read_at" IS NULL;
--> statement-breakpoint
CREATE TABLE "user_telegram_links" (
	"user_id" uuid PRIMARY KEY NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
	"chat_id" bigint NOT NULL UNIQUE,
	"display_name" text NOT NULL,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telegram_link_codes" (
	"user_id" uuid PRIMARY KEY NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
	"code_hash" text NOT NULL UNIQUE,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telegram_question_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL REFERENCES "task_terminal_requests"("id") ON DELETE CASCADE,
	"question_key" text NOT NULL,
	"user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
	"chat_id" bigint NOT NULL,
	"message_id" bigint NOT NULL,
	"prompt_message_id" bigint,
	"draft" jsonb DEFAULT '{"labels": []}'::jsonb NOT NULL,
	"state" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "telegram_question_messages_state_check" CHECK ("state" IN ('open','answered','closed')),
	CONSTRAINT "telegram_question_messages_chat_message_unique" UNIQUE ("chat_id", "message_id"),
	CONSTRAINT "telegram_question_messages_request_question_chat_unique" UNIQUE ("request_id", "question_key", "chat_id")
);
--> statement-breakpoint
CREATE TABLE "telegram_poll_state" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"offset" bigint NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "telegram_poll_state_singleton_check" CHECK ("id" = 1)
);
