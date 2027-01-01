DO $$
BEGIN
  ALTER TABLE task_command_receipts DISABLE TRIGGER task_command_receipts_append_only;
  DELETE FROM task_command_receipts WHERE action = 'acceptMapEntity';
  ALTER TABLE task_command_receipts ENABLE TRIGGER task_command_receipts_append_only;
END $$;
--> statement-breakpoint
ALTER TABLE task_command_receipts DROP CONSTRAINT task_command_receipts_action_check;
--> statement-breakpoint
ALTER TABLE task_command_receipts ADD CONSTRAINT task_command_receipts_action_check CHECK (action IN ('start','send','retryGeneration','resolveRefinement','saveDraft','publish','reconcilePublication','planning.start','planning.retry','planning.selectRoute','planning.approve','planning.replan'));
