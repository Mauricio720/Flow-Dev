ALTER TABLE "project_agent_settings" DROP CONSTRAINT "project_agent_settings_agent_check";
--> statement-breakpoint
ALTER TABLE "project_agent_settings" ADD CONSTRAINT "project_agent_settings_agent_check" CHECK ("agent" in ('issue_author','planning','skill_human'));
--> statement-breakpoint
CREATE TABLE "comprehension_experiences" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "project_id" uuid NOT NULL REFERENCES "projects"("id") ON DELETE cascade,
  "profile" text NOT NULL,
  "source_hash" text NOT NULL,
  "contract_version" integer NOT NULL,
  "source_files" jsonb NOT NULL,
  "content" jsonb,
  "report" jsonb,
  "agent" text,
  "model" text,
  "effort" text,
  "generated_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "comprehension_experiences_version_check" CHECK ("contract_version" >= 1),
  CONSTRAINT "comprehension_experiences_hash_check" CHECK (char_length("source_hash") = 64),
  CONSTRAINT "comprehension_experiences_choice_check" CHECK (("content" IS NULL AND "agent" IS NULL AND "model" IS NULL AND "effort" IS NULL AND "generated_at" IS NULL) OR ("content" IS NOT NULL AND "agent" IS NOT NULL AND "model" IS NOT NULL AND "effort" IS NOT NULL AND "generated_at" IS NOT NULL)),
  CONSTRAINT "comprehension_experiences_project_profile_hash_unique" UNIQUE ("project_id", "profile", "source_hash")
);
--> statement-breakpoint
CREATE TABLE "comprehension_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "experience_id" uuid NOT NULL REFERENCES "comprehension_experiences"("id") ON DELETE cascade,
  "source_type" text NOT NULL,
  "source_ref" text NOT NULL,
  "kind" text NOT NULL,
  "illustration_key" text,
  "host_id" text NOT NULL,
  "requested_by" uuid REFERENCES "users"("id") ON DELETE set null,
  "state" text DEFAULT 'queued' NOT NULL,
  "reason" text,
  "attempts" integer DEFAULT 0 NOT NULL,
  "fence" integer DEFAULT 0 NOT NULL,
  "lease_until" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "started_at" timestamp with time zone,
  "finished_at" timestamp with time zone,
  CONSTRAINT "comprehension_requests_kind_check" CHECK ("kind" IN ('text','illustration')),
  CONSTRAINT "comprehension_requests_state_check" CHECK ("state" IN ('queued','running','ready','failed','cancelled')),
  CONSTRAINT "comprehension_requests_key_check" CHECK (("kind" = 'text' AND "illustration_key" IS NULL) OR ("kind" = 'illustration' AND "illustration_key" IS NOT NULL)),
  CONSTRAINT "comprehension_requests_attempts_check" CHECK ("attempts" BETWEEN 0 AND 2),
  CONSTRAINT "comprehension_requests_fence_check" CHECK ("fence" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "comprehension_requests_active_unique" ON "comprehension_requests" ("experience_id", "kind", coalesce("illustration_key", '')) WHERE "state" IN ('queued','running');
--> statement-breakpoint
CREATE INDEX "comprehension_requests_host_kind_idx" ON "comprehension_requests" ("host_id", "kind", "state", "created_at");
--> statement-breakpoint
CREATE TABLE "comprehension_images" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "experience_id" uuid NOT NULL REFERENCES "comprehension_experiences"("id") ON DELETE cascade,
  "illustration_key" text NOT NULL,
  "alt_text" text NOT NULL,
  "content_type" text DEFAULT 'image/png' NOT NULL,
  "size_bytes" integer NOT NULL,
  "sha256" text NOT NULL,
  "content" bytea NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "comprehension_images_size_check" CHECK ("size_bytes" BETWEEN 1 AND 5242880 AND octet_length("content") = "size_bytes"),
  CONSTRAINT "comprehension_images_type_check" CHECK ("content_type" = 'image/png'),
  CONSTRAINT "comprehension_images_hash_check" CHECK (char_length("sha256") = 64),
  CONSTRAINT "comprehension_images_experience_key_unique" UNIQUE ("experience_id", "illustration_key")
);
--> statement-breakpoint
CREATE TABLE "comprehension_openings" (
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "project_id" uuid NOT NULL REFERENCES "projects"("id") ON DELETE cascade,
  "source_type" text NOT NULL,
  "source_ref" text NOT NULL,
  "experience_id" uuid NOT NULL REFERENCES "comprehension_experiences"("id") ON DELETE cascade,
  "opened_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "comprehension_openings_pk" PRIMARY KEY ("user_id", "project_id", "source_type", "source_ref")
);
--> statement-breakpoint
CREATE INDEX "comprehension_experiences_project_idx" ON "comprehension_experiences" ("project_id");
