DROP TABLE IF EXISTS "task_qa_images";
--> statement-breakpoint
DELETE FROM "task_review_cycles" WHERE "kind" = 'qa';
--> statement-breakpoint
DELETE FROM "task_terminal_sessions" WHERE "purpose" IN ('qa','qa_execute');
--> statement-breakpoint
DROP INDEX IF EXISTS "task_review_cycles_task_kind_started_idx";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP CONSTRAINT IF EXISTS "task_review_cycles_kind_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP CONSTRAINT "task_review_cycles_step_role_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_step_role_check" CHECK ("step_role" IN ('review','execute'));
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP COLUMN "kind";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP CONSTRAINT "task_terminal_sessions_purpose_check";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD CONSTRAINT "task_terminal_sessions_purpose_check" CHECK ("purpose" IN ('route','generate_tasks','plan_item','review','review_execute','publish'));
