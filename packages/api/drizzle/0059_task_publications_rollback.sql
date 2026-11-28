UPDATE "task_terminal_sessions" SET "purpose" = 'route' WHERE "purpose" = 'publish';
ALTER TABLE "task_terminal_sessions" DROP CONSTRAINT "task_terminal_sessions_purpose_check";
ALTER TABLE "task_terminal_sessions" ADD CONSTRAINT "task_terminal_sessions_purpose_check" CHECK ("purpose" in ('route','generate_tasks','plan_item','review','review_execute'));
ALTER TABLE "task_worktree_choices" DROP CONSTRAINT "task_worktree_choices_removed_by_fk";
ALTER TABLE "task_worktree_choices" DROP COLUMN "removed_by";
ALTER TABLE "task_worktree_choices" DROP COLUMN "removed_at";
DROP TABLE "task_publications";
