ALTER TABLE "task_review_cycles" DROP CONSTRAINT IF EXISTS "task_review_cycles_criteria_basis_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP CONSTRAINT IF EXISTS "task_review_cycles_basis_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP CONSTRAINT IF EXISTS "task_review_cycles_criteria_fk";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP COLUMN IF EXISTS "criteria_id";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP COLUMN IF EXISTS "basis";
--> statement-breakpoint
ALTER TABLE "task_route_switches" DROP COLUMN IF EXISTS "chosen_effort";
--> statement-breakpoint
ALTER TABLE "task_route_switches" DROP COLUMN IF EXISTS "chosen_model";
--> statement-breakpoint
ALTER TABLE "task_route_switches" DROP COLUMN IF EXISTS "previous_effort";
--> statement-breakpoint
ALTER TABLE "task_route_switches" DROP COLUMN IF EXISTS "previous_model";
--> statement-breakpoint
DROP TABLE IF EXISTS "task_acceptance_criteria";
