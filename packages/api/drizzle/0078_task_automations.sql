ALTER TABLE "task_review_cycles" ADD COLUMN "failure_code" text;
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_failure_code_check" CHECK ("failure_code" IS NULL OR "failure_code" = 'round_limit');
--> statement-breakpoint
ALTER TABLE "task_session_plan_runs" ADD COLUMN "pause_code" text;
--> statement-breakpoint
ALTER TABLE "task_session_plan_runs" ADD CONSTRAINT "task_session_plan_runs_pause_code_check" CHECK ("pause_code" IS NULL OR "pause_code" IN ('claim_lost','planning_not_approved','task_set_unreadable','folder_changed','session_empty','session_launch_failed','launch_refused','session_unfinished','nothing_to_start'));
--> statement-breakpoint
CREATE TABLE "task_automations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "task_id" uuid NOT NULL REFERENCES "tasks"("id") ON DELETE CASCADE,
  "project_id" uuid NOT NULL REFERENCES "projects"("id") ON DELETE RESTRICT,
  "host_id" text NOT NULL,
  "started_by" uuid NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "state" text NOT NULL DEFAULT 'running',
  "stage" text NOT NULL,
  "config" jsonb NOT NULL,
  "stage_rules" jsonb NOT NULL,
  "stage_retries" integer NOT NULL DEFAULT 0,
  "sequence" integer NOT NULL DEFAULT 0,
  "pause_code" text,
  "pause_reason" text,
  "paused_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "publication_id" uuid REFERENCES "task_publications"("id") ON DELETE SET NULL,
  "revision" integer NOT NULL DEFAULT 1,
  "request_key" uuid NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "ended_at" timestamptz,
  CONSTRAINT "task_automations_state_check" CHECK ("state" IN ('running','paused','completed','cancelled')),
  CONSTRAINT "task_automations_stage_check" CHECK ("stage" IN ('execution','review','qa','regression','publication')),
  CONSTRAINT "task_automations_pause_code_check" CHECK ("pause_code" IS NULL OR "pause_code" IN ('operator','caveats','round_limit','criteria_blocked','stage_failed','usage_limit','stage_stopped','plan_waiting','work_changed')),
  CONSTRAINT "task_automations_revision_check" CHECK ("revision" >= 1),
  CONSTRAINT "task_automations_stage_retries_check" CHECK ("stage_retries" >= 0),
  CONSTRAINT "task_automations_sequence_check" CHECK ("sequence" >= 0),
  CONSTRAINT "task_automations_pause_state_check" CHECK (("state" = 'paused') = ("pause_code" IS NOT NULL)),
  CONSTRAINT "task_automations_paused_by_check" CHECK ("paused_by" IS NULL OR "pause_code" = 'operator')
);
--> statement-breakpoint
CREATE UNIQUE INDEX "task_automations_task_active_unique" ON "task_automations" ("task_id") WHERE "state" IN ('running','paused');
--> statement-breakpoint
CREATE UNIQUE INDEX "task_automations_started_by_request_key_unique" ON "task_automations" ("started_by","request_key");
--> statement-breakpoint
CREATE INDEX "task_automations_host_state_idx" ON "task_automations" ("host_id","state");
--> statement-breakpoint
CREATE TABLE "task_automation_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "automation_id" uuid NOT NULL REFERENCES "task_automations"("id") ON DELETE CASCADE,
  "kind" text NOT NULL,
  "stage" text NOT NULL,
  "round" integer,
  "detail" text,
  "actor_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "task_automation_events_kind_check" CHECK ("kind" IN ('accepted','fix_requested','retried','paused','resumed','config_changed')),
  CONSTRAINT "task_automation_events_stage_check" CHECK ("stage" IN ('execution','review','qa','regression','publication')),
  CONSTRAINT "task_automation_events_round_check" CHECK ("round" IS NULL OR "round" >= 1),
  CONSTRAINT "task_automation_events_detail_check" CHECK ("detail" IS NULL OR char_length("detail") <= 500)
);
--> statement-breakpoint
CREATE INDEX "task_automation_events_automation_created_idx" ON "task_automation_events" ("automation_id","created_at");
