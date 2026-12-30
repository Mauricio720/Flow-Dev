UPDATE "task_review_cycles"
SET "state" = 'stopped', "ended_at" = now(), "stop_reason" = 'Integração com a base interrompida durante reversão.', "step_role" = 'regression', "updated_at" = now()
WHERE "step_role" = 'integrate' AND "state" NOT IN ('approved','accepted','stopped');
--> statement-breakpoint
UPDATE "task_review_cycles"
SET "step_role" = 'regression', "updated_at" = now()
WHERE "step_role" = 'integrate';
--> statement-breakpoint
DROP TABLE "task_base_integrations";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP CONSTRAINT "task_review_cycles_step_role_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_step_role_check" CHECK ("step_role" IN ('review','execute','qa_plan','qa','regression'));
