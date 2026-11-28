CREATE TABLE "task_publications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"host_id" text NOT NULL,
	"started_by" uuid NOT NULL,
	"request_key" uuid NOT NULL,
	"session_id" uuid,
	"agent" text NOT NULL,
	"model" text NOT NULL,
	"effort" text NOT NULL,
	"branch" text NOT NULL,
	"base_branch" text NOT NULL,
	"issue_reference" text NOT NULL,
	"state" text DEFAULT 'publishing' NOT NULL,
	"pr_url" text,
	"reason" text,
	"report" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "task_publications_agent_check" CHECK ("agent" in ('claude','codex')),
	CONSTRAINT "task_publications_model_check" CHECK (char_length("model") between 1 and 64),
	CONSTRAINT "task_publications_effort_check" CHECK (char_length("effort") between 1 and 64),
	CONSTRAINT "task_publications_branch_check" CHECK (char_length("branch") between 1 and 255),
	CONSTRAINT "task_publications_base_branch_check" CHECK (char_length("base_branch") between 1 and 255),
	CONSTRAINT "task_publications_issue_reference_check" CHECK ("issue_reference" in ('closes','refs')),
	CONSTRAINT "task_publications_state_check" CHECK ("state" in ('publishing','opened','blocked')),
	CONSTRAINT "task_publications_reason_check" CHECK ("reason" is null or char_length("reason") <= 500),
	CONSTRAINT "task_publications_report_check" CHECK ("report" is null or octet_length("report") <= 16384),
	CONSTRAINT "task_publications_revision_check" CHECK ("revision" >= 1),
	CONSTRAINT "task_publications_started_by_request_key_unique" UNIQUE("started_by","request_key"),
	CONSTRAINT "task_publications_task_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE cascade,
	CONSTRAINT "task_publications_project_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict,
	CONSTRAINT "task_publications_started_by_fk" FOREIGN KEY ("started_by") REFERENCES "public"."users"("id") ON DELETE restrict,
	CONSTRAINT "task_publications_session_fk" FOREIGN KEY ("session_id") REFERENCES "public"."task_terminal_sessions"("id") ON DELETE set null
);
CREATE UNIQUE INDEX "task_publications_task_publishing_unique" ON "task_publications" USING btree ("task_id") WHERE "state" = 'publishing';
CREATE INDEX "task_publications_host_state_idx" ON "task_publications" USING btree ("host_id","state");
ALTER TABLE "task_terminal_sessions" DROP CONSTRAINT "task_terminal_sessions_purpose_check";
ALTER TABLE "task_terminal_sessions" ADD CONSTRAINT "task_terminal_sessions_purpose_check" CHECK ("purpose" in ('route','generate_tasks','plan_item','review','review_execute','publish'));
ALTER TABLE "task_worktree_choices" ADD COLUMN "removed_at" timestamp with time zone;
ALTER TABLE "task_worktree_choices" ADD COLUMN "removed_by" uuid;
ALTER TABLE "task_worktree_choices" ADD CONSTRAINT "task_worktree_choices_removed_by_fk" FOREIGN KEY ("removed_by") REFERENCES "public"."users"("id") ON DELETE set null;
