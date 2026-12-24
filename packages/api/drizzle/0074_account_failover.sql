CREATE TABLE "task_account_failover" (
	"task_id" uuid PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_account_failover_version_check" CHECK ("version" >= 1),
	CONSTRAINT "task_account_failover_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
	CONSTRAINT "task_account_failover_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
);
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD COLUMN "continues_session_id" uuid;
--> statement-breakpoint
ALTER TABLE "task_terminal_sessions" ADD CONSTRAINT "task_terminal_sessions_continues_session_id_fk" FOREIGN KEY ("continues_session_id") REFERENCES "public"."task_terminal_sessions"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
--> statement-breakpoint
CREATE UNIQUE INDEX "task_terminal_sessions_continues_unique" ON "task_terminal_sessions" USING btree ("continues_session_id") WHERE "continues_session_id" IS NOT NULL;
