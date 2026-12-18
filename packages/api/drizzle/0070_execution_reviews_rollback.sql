DELETE FROM "task_terminal_sessions" WHERE "purpose" = 'execution_review';
--> statement-breakpoint
DROP TABLE IF EXISTS "task_execution_review_rounds";
--> statement-breakpoint
DROP TABLE IF EXISTS "task_execution_reviews";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP CONSTRAINT "task_terminal_sessions_purpose_check";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD CONSTRAINT "task_terminal_sessions_purpose_check" CHECK ("purpose" IN ('route','generate_tasks','plan_item','review','review_execute','publish','qa','qa_execute','manual_test'));
