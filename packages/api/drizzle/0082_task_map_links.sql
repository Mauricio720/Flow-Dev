ALTER TABLE tasks ADD COLUMN requires_map_target boolean NOT NULL DEFAULT false;
--> statement-breakpoint
ALTER TABLE tasks ADD COLUMN map_origin jsonb;
--> statement-breakpoint
CREATE TABLE task_map_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE restrict,
  map_id uuid NOT NULL REFERENCES project_maps(id) ON DELETE restrict,
  entity_id uuid,
  connection_id uuid,
  operation text NOT NULL,
  intent text NOT NULL,
  base_revision integer NOT NULL,
  version integer NOT NULL DEFAULT 1,
  created_by_user_id uuid NOT NULL REFERENCES users(id) ON DELETE restrict,
  updated_by_user_id uuid NOT NULL REFERENCES users(id) ON DELETE restrict,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT task_map_links_entity_fk FOREIGN KEY (map_id, entity_id) REFERENCES map_entities(map_id, id) ON DELETE restrict,
  CONSTRAINT task_map_links_connection_fk FOREIGN KEY (map_id, connection_id) REFERENCES map_connections(map_id, id) ON DELETE restrict,
  CONSTRAINT task_map_links_item_check CHECK ((entity_id IS NOT NULL)::integer + (connection_id IS NOT NULL)::integer = 1),
  CONSTRAINT task_map_links_operation_check CHECK (operation IN ('create','change','remove','investigate')),
  CONSTRAINT task_map_links_intent_check CHECK (char_length(intent) BETWEEN 1 AND 500),
  CONSTRAINT task_map_links_base_revision_check CHECK (base_revision >= 0),
  CONSTRAINT task_map_links_version_check CHECK (version >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX task_map_links_task_entity_unique ON task_map_links(task_id, entity_id) WHERE entity_id IS NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX task_map_links_task_connection_unique ON task_map_links(task_id, connection_id) WHERE connection_id IS NOT NULL;
--> statement-breakpoint
CREATE INDEX task_map_links_entity_created_idx ON task_map_links(entity_id, created_at, id);
--> statement-breakpoint
CREATE INDEX task_map_links_connection_created_idx ON task_map_links(connection_id, created_at, id);
