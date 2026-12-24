DELETE FROM "project_local_checkouts"
WHERE ctid IN (
	SELECT row_ctid FROM (
		SELECT ctid AS row_ctid, row_number() OVER (PARTITION BY "user_id", "project_id" ORDER BY "updated_at" DESC, ctid DESC) AS position
		FROM "project_local_checkouts"
	) AS ranked
	WHERE position > 1
);
--> statement-breakpoint
ALTER TABLE "project_local_checkouts" DROP CONSTRAINT IF EXISTS "project_local_checkouts_user_id_project_id_host_id_pk";
--> statement-breakpoint
ALTER TABLE "project_local_checkouts" DROP COLUMN IF EXISTS "host_id";
--> statement-breakpoint
ALTER TABLE "project_local_checkouts" ADD CONSTRAINT "project_local_checkouts_user_id_project_id_pk" PRIMARY KEY ("user_id", "project_id");
--> statement-breakpoint
ALTER TABLE "terminal_session_hosts" DROP COLUMN IF EXISTS "last_seen_at";
--> statement-breakpoint
DROP TABLE IF EXISTS "task_machines";
