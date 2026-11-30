ALTER TABLE "task_review_cycles" ADD COLUMN "kind" text DEFAULT 'review' NOT NULL;
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_kind_check" CHECK ("kind" IN ('review','qa'));
--> statement-breakpoint
ALTER TABLE "task_review_cycles" DROP CONSTRAINT "task_review_cycles_step_role_check";
--> statement-breakpoint
ALTER TABLE "task_review_cycles" ADD CONSTRAINT "task_review_cycles_step_role_check" CHECK ("step_role" IN ('review','execute','qa_plan','qa'));
--> statement-breakpoint
CREATE INDEX "task_review_cycles_task_kind_started_idx" ON "task_review_cycles" USING btree ("task_id","kind","started_at" DESC);
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" DROP CONSTRAINT "task_terminal_sessions_purpose_check";
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD CONSTRAINT "task_terminal_sessions_purpose_check" CHECK ("purpose" IN ('route','generate_tasks','plan_item','review','review_execute','publish','qa','qa_execute'));
--> statement-breakpoint
CREATE TABLE "task_qa_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"round_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"source_path" text NOT NULL,
	"failure" text,
	"content_type" text,
	"byte_size" integer,
	"sha256" text,
	"content" bytea,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_qa_images_round_fk" FOREIGN KEY ("round_id") REFERENCES "public"."task_review_rounds"("id") ON DELETE CASCADE,
	CONSTRAINT "task_qa_images_task_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE CASCADE,
	CONSTRAINT "task_qa_images_project_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE RESTRICT,
	CONSTRAINT "task_qa_images_failure_check" CHECK ("failure" IS NULL OR "failure" IN ('outside','not_found','not_image','too_large','limit')),
	CONSTRAINT "task_qa_images_content_type_check" CHECK ("content_type" IS NULL OR "content_type" IN ('image/png','image/jpeg','image/gif','image/webp')),
	CONSTRAINT "task_qa_images_content_size_check" CHECK ("content" IS NULL OR ("byte_size" BETWEEN 1 AND 5242880 AND "byte_size" = octet_length("content"))),
	CONSTRAINT "task_qa_images_failure_content_check" CHECK (("failure" IS NULL) = ("content" IS NOT NULL)),
	CONSTRAINT "task_qa_images_round_source_unique" UNIQUE ("round_id","source_path")
);
--> statement-breakpoint
CREATE INDEX "task_qa_images_task_round_idx" ON "task_qa_images" USING btree ("task_id","round_id");
