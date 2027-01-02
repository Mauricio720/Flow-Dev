UPDATE task_automations SET state = 'cancelled', pause_code = NULL, pause_reason = NULL, paused_by = NULL, ended_at = now(), updated_at = now() WHERE state = 'paused' AND pause_code = 'map_pending';
--> statement-breakpoint
DELETE FROM task_terminal_sessions WHERE purpose = 'map_reconciliation';
--> statement-breakpoint
DROP TABLE task_map_proposals;
--> statement-breakpoint
DROP TABLE task_map_proposal_runs;
--> statement-breakpoint
DROP TABLE task_map_reconciliations;
--> statement-breakpoint
DROP TABLE task_map_context_deliveries;
--> statement-breakpoint
DROP TABLE task_map_contexts;
--> statement-breakpoint
DROP TABLE map_entity_guides;
--> statement-breakpoint
ALTER TABLE map_revisions DROP COLUMN task_id;
--> statement-breakpoint
ALTER TABLE task_terminal_sessions DROP CONSTRAINT task_terminal_sessions_purpose_check;
--> statement-breakpoint
ALTER TABLE task_terminal_sessions ADD CONSTRAINT task_terminal_sessions_purpose_check CHECK (purpose IN ('route','generate_tasks','plan_item','review','review_execute','publish','qa','qa_execute','manual_test','execution_review','regression','regression_execute'));
--> statement-breakpoint
ALTER TABLE task_automations DROP CONSTRAINT task_automations_pause_code_check;
--> statement-breakpoint
ALTER TABLE task_automations ADD CONSTRAINT task_automations_pause_code_check CHECK (pause_code IS NULL OR pause_code IN ('operator','caveats','round_limit','criteria_blocked','stage_failed','usage_limit','stage_stopped','plan_waiting','work_changed'));
