CREATE TABLE map_entity_guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  map_id uuid NOT NULL REFERENCES project_maps(id) ON DELETE CASCADE,
  entity_id uuid NOT NULL,
  kind text NOT NULL,
  name text NOT NULL,
  path text NOT NULL,
  other_paths text[] NOT NULL DEFAULT '{}',
  created_by_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT map_entity_guides_entity_fk FOREIGN KEY (map_id, entity_id) REFERENCES map_entities(map_id, id) ON DELETE CASCADE,
  CONSTRAINT map_entity_guides_kind_check CHECK (kind IN ('skill','rule','spec')),
  CONSTRAINT map_entity_guides_unique UNIQUE (entity_id, kind, path)
);
--> statement-breakpoint
CREATE INDEX map_entity_guides_map_entity_idx ON map_entity_guides(map_id, entity_id);
--> statement-breakpoint
CREATE TABLE task_map_contexts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  number integer NOT NULL,
  content_hash text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT task_map_contexts_number_check CHECK (number >= 1),
  CONSTRAINT task_map_contexts_hash_check CHECK (content_hash ~ '^[0-9a-f]{64}$'),
  CONSTRAINT task_map_contexts_task_number_unique UNIQUE (task_id, number),
  CONSTRAINT task_map_contexts_task_hash_unique UNIQUE (task_id, content_hash)
);
--> statement-breakpoint
CREATE TABLE task_map_context_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  context_id uuid NOT NULL REFERENCES task_map_contexts(id) ON DELETE CASCADE,
  session_id uuid REFERENCES task_terminal_sessions(id) ON DELETE CASCADE,
  operation_id uuid REFERENCES task_operations(id) ON DELETE CASCADE,
  missing_guides text[] NOT NULL DEFAULT '{}',
  delivered_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT task_map_context_deliveries_destination_check CHECK ((session_id IS NOT NULL)::integer + (operation_id IS NOT NULL)::integer = 1),
  CONSTRAINT task_map_context_deliveries_context_session_unique UNIQUE (context_id, session_id),
  CONSTRAINT task_map_context_deliveries_context_operation_unique UNIQUE (context_id, operation_id)
);
--> statement-breakpoint
CREATE INDEX task_map_context_deliveries_operation_idx ON task_map_context_deliveries(operation_id);
--> statement-breakpoint
CREATE TABLE task_map_reconciliations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
  code_tree text NOT NULL,
  state text NOT NULL DEFAULT 'open',
  notes text NOT NULL DEFAULT '',
  concluded_by uuid REFERENCES users(id) ON DELETE SET NULL,
  concluded_at timestamptz,
  revision_from integer NOT NULL,
  revision_to integer,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT task_map_reconciliations_state_check CHECK (state IN ('open','concluded')),
  CONSTRAINT task_map_reconciliations_revision_check CHECK (revision_from >= 0 AND (revision_to IS NULL OR revision_to >= revision_from)),
  CONSTRAINT task_map_reconciliations_version_check CHECK (version >= 1),
  CONSTRAINT task_map_reconciliations_task_code_unique UNIQUE (task_id, code_tree)
);
--> statement-breakpoint
CREATE INDEX task_map_reconciliations_project_state_idx ON task_map_reconciliations(project_id, state);
--> statement-breakpoint
CREATE TABLE task_map_proposal_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  reconciliation_id uuid NOT NULL REFERENCES task_map_reconciliations(id) ON DELETE CASCADE,
  link_ids uuid[],
  request text NOT NULL,
  request_key uuid,
  requested_by uuid REFERENCES users(id) ON DELETE SET NULL,
  host_id text NOT NULL,
  session_id uuid REFERENCES task_terminal_sessions(id) ON DELETE SET NULL,
  item_references jsonb NOT NULL DEFAULT '[]',
  agent text NOT NULL,
  model text NOT NULL,
  effort text,
  state text NOT NULL DEFAULT 'queued',
  reason text,
  revision integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT task_map_proposal_runs_state_check CHECK (state IN ('queued','generating','ready','failed')),
  CONSTRAINT task_map_proposal_runs_agent_check CHECK (agent IN ('claude','codex')),
  CONSTRAINT task_map_proposal_runs_revision_check CHECK (revision >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX task_map_proposal_runs_active_unique ON task_map_proposal_runs(reconciliation_id) WHERE state IN ('queued','generating');
--> statement-breakpoint
CREATE UNIQUE INDEX task_map_proposal_runs_request_key_unique ON task_map_proposal_runs(reconciliation_id, request_key) WHERE request_key IS NOT NULL;
--> statement-breakpoint
CREATE TABLE task_map_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  reconciliation_id uuid NOT NULL REFERENCES task_map_reconciliations(id) ON DELETE CASCADE,
  link_id uuid NOT NULL REFERENCES task_map_links(id) ON DELETE CASCADE,
  outcome text,
  operations jsonb NOT NULL DEFAULT '[]',
  item_versions jsonb NOT NULL DEFAULT '{}',
  removal jsonb,
  explanation text,
  decision text,
  decision_reason text,
  decided_by uuid REFERENCES users(id) ON DELETE SET NULL,
  decided_at timestamptz,
  settled_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  CONSTRAINT task_map_proposals_outcome_check CHECK (outcome IS NULL OR outcome IN ('created','changed','unchanged','removed')),
  CONSTRAINT task_map_proposals_decision_check CHECK (decision IS NULL OR decision IN ('accepted','rejected','unchanged')),
  CONSTRAINT task_map_proposals_decision_reason_check CHECK (decision NOT IN ('rejected','unchanged') OR char_length(trim(coalesce(decision_reason, ''))) > 0),
  CONSTRAINT task_map_proposals_version_check CHECK (version >= 1),
  CONSTRAINT task_map_proposals_reconciliation_link_unique UNIQUE (reconciliation_id, link_id)
);
--> statement-breakpoint
ALTER TABLE map_revisions ADD COLUMN task_id uuid REFERENCES tasks(id) ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE task_terminal_sessions DROP CONSTRAINT task_terminal_sessions_purpose_check;
--> statement-breakpoint
ALTER TABLE task_terminal_sessions ADD CONSTRAINT task_terminal_sessions_purpose_check CHECK (purpose IN ('route','generate_tasks','plan_item','review','review_execute','publish','qa','qa_execute','manual_test','execution_review','regression','regression_execute','map_reconciliation'));
--> statement-breakpoint
ALTER TABLE task_automations DROP CONSTRAINT task_automations_pause_code_check;
--> statement-breakpoint
ALTER TABLE task_automations ADD CONSTRAINT task_automations_pause_code_check CHECK (pause_code IS NULL OR pause_code IN ('operator','caveats','round_limit','criteria_blocked','stage_failed','usage_limit','stage_stopped','plan_waiting','work_changed','map_pending'));
