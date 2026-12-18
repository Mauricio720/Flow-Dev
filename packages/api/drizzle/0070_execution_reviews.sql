CREATE TABLE "task_execution_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"execution_session_id" uuid NOT NULL,
	"reviewer_mode" text NOT NULL,
	"reviewer_agent" text,
	"reviewer_model" text,
	"reviewer_effort" text,
	"reviewer_session_id" uuid,
	"state" text DEFAULT 'implementing' NOT NULL,
	"round" integer DEFAULT 0 NOT NULL,
	"decided_by_user_id" uuid,
	"decided_at" timestamp with time zone,
	"decision_request_key" uuid,
	"guidance" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_execution_reviews_task_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
	CONSTRAINT "task_execution_reviews_execution_session_fk" FOREIGN KEY ("execution_session_id") REFERENCES "public"."task_terminal_sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
	CONSTRAINT "task_execution_reviews_reviewer_session_fk" FOREIGN KEY ("reviewer_session_id") REFERENCES "public"."task_terminal_sessions"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
	CONSTRAINT "task_execution_reviews_decided_by_fk" FOREIGN KEY ("decided_by_user_id") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
	CONSTRAINT "task_execution_reviews_reviewer_mode_check" CHECK ("reviewer_mode" IN ('same','other')),
	CONSTRAINT "task_execution_reviews_reviewer_check" CHECK (("reviewer_mode" = 'same' AND "reviewer_agent" IS NULL AND "reviewer_model" IS NULL AND "reviewer_effort" IS NULL) OR ("reviewer_mode" = 'other' AND "reviewer_agent" IS NOT NULL AND "reviewer_model" IS NOT NULL)),
	CONSTRAINT "task_execution_reviews_state_check" CHECK ("state" IN ('implementing','reviewing','fixing','blocked','approved','accepted')),
	CONSTRAINT "task_execution_reviews_round_check" CHECK ("round" >= 0),
	CONSTRAINT "task_execution_reviews_guidance_check" CHECK ("guidance" IS NULL OR (char_length(btrim("guidance")) >= 1 AND char_length("guidance") <= 2000)),
	CONSTRAINT "task_execution_reviews_decision_check" CHECK (("decided_by_user_id" IS NULL AND "decided_at" IS NULL AND "decision_request_key" IS NULL AND "guidance" IS NULL) OR ("decided_by_user_id" IS NOT NULL AND "decided_at" IS NOT NULL AND "decision_request_key" IS NOT NULL)),
	CONSTRAINT "task_execution_reviews_accepted_check" CHECK ("state" <> 'accepted' OR ("decided_by_user_id" IS NOT NULL AND "guidance" IS NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "task_execution_reviews_session_unique" ON "task_execution_reviews" USING btree ("execution_session_id");
--> statement-breakpoint
CREATE INDEX "task_execution_reviews_task_idx" ON "task_execution_reviews" USING btree ("task_id");
--> statement-breakpoint
CREATE TABLE "task_execution_review_rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"review_id" uuid NOT NULL,
	"round" integer NOT NULL,
	"criteria_id" uuid NOT NULL,
	"report_artifact_id" uuid NOT NULL,
	"report_version" integer NOT NULL,
	"verdict" text NOT NULL,
	"fulfilled" integer NOT NULL,
	"pending" integer NOT NULL,
	"blocked" integer NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_execution_review_rounds_review_fk" FOREIGN KEY ("review_id") REFERENCES "public"."task_execution_reviews"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
	CONSTRAINT "task_execution_review_rounds_criteria_fk" FOREIGN KEY ("criteria_id") REFERENCES "public"."task_acceptance_criteria"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
	CONSTRAINT "task_execution_review_rounds_artifact_fk" FOREIGN KEY ("report_artifact_id") REFERENCES "public"."task_artifacts"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
	CONSTRAINT "task_execution_review_rounds_round_check" CHECK ("round" >= 1),
	CONSTRAINT "task_execution_review_rounds_version_check" CHECK ("report_version" >= 1),
	CONSTRAINT "task_execution_review_rounds_verdict_check" CHECK ("verdict" IN ('approved','pending','blocked')),
	CONSTRAINT "task_execution_review_rounds_counts_check" CHECK ("fulfilled" >= 0 AND "pending" >= 0 AND "blocked" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "task_execution_review_rounds_review_round_unique" ON "task_execution_review_rounds" USING btree ("review_id","round");
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP CONSTRAINT "task_terminal_sessions_purpose_check";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD CONSTRAINT "task_terminal_sessions_purpose_check" CHECK ("purpose" IN ('route','generate_tasks','plan_item','review','review_execute','publish','qa','qa_execute','manual_test','execution_review'));
