ALTER TABLE task_command_receipts DROP CONSTRAINT task_command_receipts_action_check;
--> statement-breakpoint
ALTER TABLE task_command_receipts ADD CONSTRAINT task_command_receipts_action_check CHECK (action IN ('start','send','retryGeneration','resolveRefinement','saveDraft','acceptMapEntity','publish','reconcilePublication','planning.start','planning.retry','planning.selectRoute','planning.approve','planning.replan'));
