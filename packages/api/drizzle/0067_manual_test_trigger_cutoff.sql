CREATE TABLE "task_manual_test_trigger_cutoff" (
	"id" integer PRIMARY KEY NOT NULL CHECK ("id" = 1),
	"cutoff_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
INSERT INTO "task_manual_test_trigger_cutoff" ("id", "cutoff_at") VALUES (1, now());
