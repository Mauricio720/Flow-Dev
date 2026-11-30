CREATE TABLE "user_notification_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
	"email" text,
	"email_confirmed_at" timestamp with time zone,
	"pending_email" text,
	"pending_token_hash" text,
	"pending_expires_at" timestamp with time zone,
	"unsubscribe_token_hash" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"notify_waiting" boolean DEFAULT true NOT NULL,
	"notify_completed" boolean DEFAULT true NOT NULL,
	"notify_failures" boolean DEFAULT true NOT NULL,
	"last_failure_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_notification_settings_pending_check" CHECK (("pending_email" IS NULL AND "pending_token_hash" IS NULL AND "pending_expires_at" IS NULL) OR ("pending_email" IS NOT NULL AND "pending_token_hash" IS NOT NULL AND "pending_expires_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "notification_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
	"task_id" uuid REFERENCES "tasks"("id") ON DELETE CASCADE,
	"project_id" uuid,
	"kind" text NOT NULL,
	"occurrence_key" text NOT NULL UNIQUE,
	"refs" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"content" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"state" text DEFAULT 'pending' NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone,
	"provider_id" text,
	"discard_reason" text,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_deliveries_state_check" CHECK ("state" IN ('pending','sent','discarded','failed')),
	CONSTRAINT "notification_deliveries_attempts_check" CHECK ("attempts" >= 0)
);
--> statement-breakpoint
CREATE INDEX "notification_deliveries_due_idx" ON "notification_deliveries" USING btree ("next_attempt_at") WHERE "state" = 'pending';
