CREATE TABLE "task_review_fix_labels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cycle_id" uuid NOT NULL,
	"label" text NOT NULL,
	"agent" text NOT NULL,
	"model" text NOT NULL,
	"effort" text NOT NULL,
	"chosen" boolean DEFAULT false NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_review_fix_labels_cycle_fk" FOREIGN KEY ("cycle_id") REFERENCES "public"."task_review_cycles"("id") ON DELETE CASCADE,
	CONSTRAINT "task_review_fix_labels_session_fk" FOREIGN KEY ("session_id") REFERENCES "public"."task_terminal_sessions"("id") ON DELETE SET NULL,
	CONSTRAINT "task_review_fix_labels_label_check" CHECK (char_length("label") between 1 and 32),
	CONSTRAINT "task_review_fix_labels_agent_check" CHECK ("agent" in ('claude','codex')),
	CONSTRAINT "task_review_fix_labels_model_check" CHECK (char_length("model") between 1 and 64),
	CONSTRAINT "task_review_fix_labels_effort_check" CHECK (char_length("effort") between 1 and 64),
	CONSTRAINT "task_review_fix_labels_cycle_label_unique" UNIQUE ("cycle_id", "label")
);
--> statement-breakpoint
CREATE TABLE "task_review_fix_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cycle_id" uuid NOT NULL,
	"round" integer NOT NULL,
	"position" integer NOT NULL,
	"number" integer,
	"label" text NOT NULL,
	"complexity" text,
	"findings" text NOT NULL,
	"state" text DEFAULT 'pending' NOT NULL,
	"session_id" uuid,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	CONSTRAINT "task_review_fix_batches_cycle_fk" FOREIGN KEY ("cycle_id") REFERENCES "public"."task_review_cycles"("id") ON DELETE CASCADE,
	CONSTRAINT "task_review_fix_batches_session_fk" FOREIGN KEY ("session_id") REFERENCES "public"."task_terminal_sessions"("id") ON DELETE SET NULL,
	CONSTRAINT "task_review_fix_batches_round_check" CHECK ("round" >= 1),
	CONSTRAINT "task_review_fix_batches_position_check" CHECK ("position" >= 1),
	CONSTRAINT "task_review_fix_batches_number_check" CHECK ("number" IS NULL OR "number" >= 1),
	CONSTRAINT "task_review_fix_batches_complexity_check" CHECK ("complexity" IS NULL OR "complexity" IN ('low','medium','high','critical')),
	CONSTRAINT "task_review_fix_batches_findings_check" CHECK (char_length("findings") <= 200),
	CONSTRAINT "task_review_fix_batches_state_check" CHECK ("state" IN ('pending','running','done','skipped')),
	CONSTRAINT "task_review_fix_batches_cycle_round_position_unique" UNIQUE ("cycle_id", "round", "position")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "task_review_fix_batches_running_cycle_unique" ON "task_review_fix_batches" USING btree ("cycle_id") WHERE "state" = 'running';
