CREATE TABLE "task_acceptance_criteria" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"planning_decision_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"path" text NOT NULL,
	"artifact_id" uuid NOT NULL,
	"artifact_version" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"adjustment" text,
	"decided_by_user_id" uuid,
	"decided_at" timestamp with time zone,
	"decision_request_key" uuid,
	"proposed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_acceptance_criteria_task_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
	CONSTRAINT "task_acceptance_criteria_planning_decision_fk" FOREIGN KEY ("planning_decision_id") REFERENCES "public"."task_planning_decisions"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
	CONSTRAINT "task_acceptance_criteria_session_fk" FOREIGN KEY ("session_id") REFERENCES "public"."task_terminal_sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
	CONSTRAINT "task_acceptance_criteria_artifact_fk" FOREIGN KEY ("artifact_id") REFERENCES "public"."task_artifacts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
	CONSTRAINT "task_acceptance_criteria_decided_by_fk" FOREIGN KEY ("decided_by_user_id") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
	CONSTRAINT "task_acceptance_criteria_path_check" CHECK ("path" ~ '^docs/specs/[a-z0-9-]{1,60}/criterios\.md$'),
	CONSTRAINT "task_acceptance_criteria_artifact_version_check" CHECK ("artifact_version" >= 1),
	CONSTRAINT "task_acceptance_criteria_status_check" CHECK ("status" IN ('pending','approved','adjust_requested')),
	CONSTRAINT "task_acceptance_criteria_adjustment_check" CHECK (("status" = 'adjust_requested' AND "adjustment" IS NOT NULL AND char_length(btrim("adjustment")) >= 1 AND char_length("adjustment") <= 2000) OR ("status" <> 'adjust_requested' AND "adjustment" IS NULL)),
	CONSTRAINT "task_acceptance_criteria_decision_check" CHECK (("status" = 'pending' AND "decided_by_user_id" IS NULL AND "decided_at" IS NULL AND "decision_request_key" IS NULL) OR ("status" IN ('approved','adjust_requested') AND "decided_by_user_id" IS NOT NULL AND "decided_at" IS NOT NULL AND "decision_request_key" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "task_acceptance_criteria_session_pending_unique" ON "task_acceptance_criteria" USING btree ("session_id") WHERE "status" = 'pending';
--> statement-breakpoint
CREATE UNIQUE INDEX "task_acceptance_criteria_decision_approved_unique" ON "task_acceptance_criteria" USING btree ("planning_decision_id") WHERE "status" = 'approved';
--> statement-breakpoint
CREATE INDEX "task_acceptance_criteria_task_proposed_idx" ON "task_acceptance_criteria" USING btree ("task_id","proposed_at");
--> statement-breakpoint
ALTER TABLE "task_route_switches" ADD COLUMN "previous_model" text;
--> statement-breakpoint
ALTER TABLE "task_route_switches" ADD COLUMN "previous_effort" text;
--> statement-breakpoint
ALTER TABLE "task_route_switches" ADD COLUMN "chosen_model" text;
--> statement-breakpoint
ALTER TABLE "task_route_switches" ADD COLUMN "chosen_effort" text;
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD COLUMN "basis" text DEFAULT 'tasks' NOT NULL;
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD COLUMN "criteria_id" uuid;
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_criteria_fk" FOREIGN KEY ("criteria_id") REFERENCES "public"."task_acceptance_criteria"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_basis_check" CHECK ("basis" IN ('tasks','criteria','issue'));
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_criteria_basis_check" CHECK (("basis" = 'criteria') = ("criteria_id" IS NOT NULL));
