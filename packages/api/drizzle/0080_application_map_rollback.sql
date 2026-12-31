DROP TABLE map_chat_requests;
--> statement-breakpoint
DROP TABLE map_chat_messages;
--> statement-breakpoint
DROP TABLE map_revisions;
--> statement-breakpoint
DROP TABLE map_positions;
--> statement-breakpoint
DROP TABLE map_connections;
--> statement-breakpoint
DROP TABLE map_entities;
--> statement-breakpoint
DROP TABLE project_maps;
--> statement-breakpoint
DELETE FROM project_agent_settings WHERE agent = 'system_design';
--> statement-breakpoint
ALTER TABLE project_agent_settings DROP CONSTRAINT project_agent_settings_agent_check;
--> statement-breakpoint
ALTER TABLE project_agent_settings ADD CONSTRAINT project_agent_settings_agent_check CHECK (agent in ('issue_author','planning','skill_human'));
