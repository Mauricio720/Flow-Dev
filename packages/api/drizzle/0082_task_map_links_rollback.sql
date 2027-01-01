DROP TABLE task_map_links;
--> statement-breakpoint
ALTER TABLE tasks DROP COLUMN map_origin;
--> statement-breakpoint
ALTER TABLE tasks DROP COLUMN requires_map_target;
