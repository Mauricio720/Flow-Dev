ALTER TABLE "task_terminal_sessions" DROP COLUMN IF EXISTS "tokens_at";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP COLUMN IF EXISTS "tokens_base";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP COLUMN IF EXISTS "tokens_output";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP COLUMN IF EXISTS "tokens_cache_write";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP COLUMN IF EXISTS "tokens_cache_read";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP COLUMN IF EXISTS "tokens_input";
--> statement-breakpoint
DROP TABLE IF EXISTS "agent_usage_limits";
