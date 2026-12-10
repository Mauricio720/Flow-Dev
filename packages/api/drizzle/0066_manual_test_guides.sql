CREATE TABLE "task_manual_test_guides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL REFERENCES "tasks"("id") ON DELETE CASCADE,
	"project_id" uuid NOT NULL REFERENCES "projects"("id") ON DELETE RESTRICT,
	"host_id" text NOT NULL,
	"trigger" text NOT NULL,
	"source_session_id" uuid REFERENCES "task_terminal_sessions"("id") ON DELETE SET NULL,
	"source_cycle_id" uuid,
	"actor_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
	"agent" text NOT NULL,
	"model" text NOT NULL,
	"effort" text NOT NULL,
	"state" text NOT NULL,
	"session_id" uuid REFERENCES "task_terminal_sessions"("id") ON DELETE SET NULL,
	"content" text,
	"prepare_steps" jsonb,
	"reason" text,
	"revision" integer NOT NULL DEFAULT 1,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	CONSTRAINT "task_manual_test_guides_trigger_check" CHECK ("trigger" IN ('tasks_completed','direct_finished','review_fixed','qa_fixed')),
	CONSTRAINT "task_manual_test_guides_state_check" CHECK ("state" IN ('queued','generating','ready','failed')),
	CONSTRAINT "task_manual_test_guides_revision_check" CHECK ("revision" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "task_manual_test_guides_task_queued_unique" ON "task_manual_test_guides" USING btree ("task_id") WHERE "state" = 'queued';
--> statement-breakpoint
CREATE UNIQUE INDEX "task_manual_test_guides_task_generating_unique" ON "task_manual_test_guides" USING btree ("task_id") WHERE "state" = 'generating';
--> statement-breakpoint
CREATE INDEX "task_manual_test_guides_task_created_idx" ON "task_manual_test_guides" USING btree ("task_id", "created_at" DESC);
--> statement-breakpoint
CREATE INDEX "task_manual_test_guides_host_state_idx" ON "task_manual_test_guides" USING btree ("host_id", "state");
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP CONSTRAINT "task_terminal_sessions_purpose_check";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD CONSTRAINT "task_terminal_sessions_purpose_check" CHECK ("purpose" IN ('route','generate_tasks','plan_item','review','review_execute','publish','qa','qa_execute','manual_test'));
