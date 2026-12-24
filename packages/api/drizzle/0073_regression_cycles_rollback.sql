DELETE FROM "task_review_cycles" WHERE "kind" = 'regression';
--> statement-breakpoint
DELETE FROM "task_terminal_sessions" WHERE "purpose" IN ('regression','regression_execute');
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP CONSTRAINT "task_review_cycles_kind_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_kind_check" CHECK ("kind" IN ('review','qa'));
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP CONSTRAINT "task_review_cycles_step_role_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_step_role_check" CHECK ("step_role" IN ('review','execute','qa_plan','qa'));
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP COLUMN "code_tree";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP CONSTRAINT "task_terminal_sessions_purpose_check";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD CONSTRAINT "task_terminal_sessions_purpose_check" CHECK ("purpose" IN ('route','generate_tasks','plan_item','review','review_execute','publish','qa','qa_execute','manual_test','execution_review'));
