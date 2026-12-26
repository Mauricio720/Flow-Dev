DROP TABLE "task_automation_events";
--> statement-breakpoint
DROP TABLE "task_automations";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP CONSTRAINT "task_review_cycles_failure_code_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP COLUMN "failure_code";
--> statement-breakpoint
ALTER TABLE "task_session_plan_runs" DROP CONSTRAINT "task_session_plan_runs_pause_code_check";
--> statement-breakpoint
ALTER TABLE "task_session_plan_runs" DROP COLUMN "pause_code";
