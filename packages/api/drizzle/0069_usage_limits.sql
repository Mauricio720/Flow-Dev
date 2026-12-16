CREATE TABLE "agent_usage_limits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_id" text NOT NULL,
	"provider" text NOT NULL,
	"account_id" uuid,
	"limits" jsonb,
	"read_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"failure" text,
	CONSTRAINT "agent_usage_limits_provider_check" CHECK ("provider" IN ('claude','codex')),
	CONSTRAINT "agent_usage_limits_account_id_agent_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."agent_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION
);
--> statement-breakpoint
CREATE UNIQUE INDEX "agent_usage_limits_account_unique" ON "agent_usage_limits" USING btree ("account_id") WHERE "account_id" IS NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "agent_usage_limits_default_unique" ON "agent_usage_limits" USING btree ("host_id","provider") WHERE "account_id" IS NULL;
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD COLUMN "tokens_input" bigint;
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD COLUMN "tokens_cache_read" bigint;
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD COLUMN "tokens_cache_write" bigint;
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD COLUMN "tokens_output" bigint;
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD COLUMN "tokens_base" jsonb;
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD COLUMN "tokens_at" timestamp with time zone;
