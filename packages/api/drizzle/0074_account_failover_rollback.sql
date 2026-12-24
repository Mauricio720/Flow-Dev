DROP INDEX IF EXISTS "task_terminal_sessions_continues_unique";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP CONSTRAINT IF EXISTS "task_terminal_sessions_continues_session_id_fk";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP COLUMN IF EXISTS "continues_session_id";
--> statement-breakpoint
DROP TABLE IF EXISTS "task_account_failover";
