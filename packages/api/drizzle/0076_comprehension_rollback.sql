DROP TABLE IF EXISTS "comprehension_openings";
--> statement-breakpoint
DROP TABLE IF EXISTS "comprehension_images";
--> statement-breakpoint
DROP TABLE IF EXISTS "comprehension_requests";
--> statement-breakpoint
DROP TABLE IF EXISTS "comprehension_experiences";
--> statement-breakpoint
DELETE FROM "project_agent_settings" WHERE "agent" = 'skill_human';
--> statement-breakpoint
ALTER TABLE "project_agent_settings" DROP CONSTRAINT "project_agent_settings_agent_check";
--> statement-breakpoint
ALTER TABLE "project_agent_settings" ADD CONSTRAINT "project_agent_settings_agent_check" CHECK ("agent" in ('issue_author','planning'));
--> statement-breakpoint
