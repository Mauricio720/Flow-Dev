ALTER TABLE "task_review_cycles" DROP CONSTRAINT "task_review_cycles_step_role_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_step_role_check" CHECK ("step_role" IN ('review','execute','qa_plan','qa','regression','integrate'));
--> statement-breakpoint
CREATE TABLE "task_base_integrations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "task_id" uuid NOT NULL REFERENCES "tasks"("id") ON DELETE CASCADE,
  "cycle_id" uuid REFERENCES "task_review_cycles"("id") ON DELETE SET NULL,
  "round" integer,
  "publication_id" uuid REFERENCES "task_publications"("id") ON DELETE SET NULL,
  "moment" text NOT NULL,
  "base_branch" text NOT NULL,
  "base_sha" text,
  "result" text NOT NULL,
  "files" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "extra_files" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "pull_requests" jsonb,
  "backup_ref" text,
  "merged_tree" text,
  "failure" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "finished_at" timestamptz,
  CONSTRAINT "task_base_integrations_moment_check" CHECK ("moment" IN ('start','regression','publication','opened')),
  CONSTRAINT "task_base_integrations_result_check" CHECK ("result" IN ('current','integrated','resolving','resolved','failed','conflict','kept_local','unavailable')),
  CONSTRAINT "task_base_integrations_round_check" CHECK ("round" IS NULL OR "round" >= 1),
  CONSTRAINT "task_base_integrations_files_array_check" CHECK (jsonb_typeof("files") = 'array'),
  CONSTRAINT "task_base_integrations_extra_files_array_check" CHECK (jsonb_typeof("extra_files") = 'array'),
  CONSTRAINT "task_base_integrations_pull_requests_array_check" CHECK ("pull_requests" IS NULL OR jsonb_typeof("pull_requests") = 'array')
);
--> statement-breakpoint
CREATE UNIQUE INDEX "task_base_integrations_task_resolving_unique" ON "task_base_integrations" ("task_id") WHERE "result" = 'resolving';
--> statement-breakpoint
CREATE INDEX "task_base_integrations_task_moment_created_idx" ON "task_base_integrations" ("task_id","moment","created_at" DESC);
--> statement-breakpoint
CREATE INDEX "task_base_integrations_cycle_created_idx" ON "task_base_integrations" ("cycle_id","created_at");
