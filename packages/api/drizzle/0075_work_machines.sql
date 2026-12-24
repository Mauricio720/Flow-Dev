CREATE TABLE "task_machines" (
	"task_id" uuid PRIMARY KEY NOT NULL,
	"host_id" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"assigned_by" uuid,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_machines_version_check" CHECK ("version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "task_machines" ADD CONSTRAINT "task_machines_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "task_machines" ADD CONSTRAINT "task_machines_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "task_machines_host_id_idx" ON "task_machines" USING btree ("host_id");
--> statement-breakpoint
INSERT INTO "task_machines" ("task_id", "host_id", "version", "assigned_by")
SELECT DISTINCT ON ("task_id") "task_id", "host_id", 1, NULL
FROM "task_terminal_sessions"
WHERE "host_id" IS NOT NULL AND "launch_failed_at" IS NULL
ORDER BY "task_id", "opened_at" DESC;
--> statement-breakpoint
ALTER TABLE "project_local_checkouts" ADD COLUMN "host_id" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "terminal_session_hosts" ADD COLUMN "last_seen_at" timestamp with time zone;
--> statement-breakpoint
WITH session_hosts AS (
	SELECT DISTINCT ON ("user_id", "project_id") "user_id", "project_id", "host_id"
	FROM "task_terminal_sessions"
	WHERE "host_id" IS NOT NULL
	ORDER BY "user_id", "project_id", "opened_at" DESC
), latest_host AS (
	SELECT "host_id" FROM "terminal_session_hosts"
	ORDER BY coalesce("last_seen_at", "heartbeat_at") DESC LIMIT 1
)
UPDATE "project_local_checkouts" AS checkout
SET "host_id" = coalesce(session_hosts."host_id", (SELECT "host_id" FROM latest_host), '')
FROM session_hosts
WHERE checkout."user_id" = session_hosts."user_id" AND checkout."project_id" = session_hosts."project_id";
--> statement-breakpoint
WITH latest_host AS (
	SELECT "host_id" FROM "terminal_session_hosts"
	ORDER BY coalesce("last_seen_at", "heartbeat_at") DESC LIMIT 1
)
UPDATE "project_local_checkouts"
SET "host_id" = (SELECT "host_id" FROM latest_host)
WHERE "host_id" = '' AND EXISTS (SELECT 1 FROM latest_host);
--> statement-breakpoint
ALTER TABLE "project_local_checkouts" DROP CONSTRAINT "project_local_checkouts_user_id_project_id_pk";
--> statement-breakpoint
ALTER TABLE "project_local_checkouts" ADD CONSTRAINT "project_local_checkouts_user_id_project_id_host_id_pk" PRIMARY KEY ("user_id", "project_id", "host_id");
