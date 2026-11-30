import { sql } from "drizzle-orm";

export function lastActivitySql() {
  return sql<string>`greatest(
    task_issue_claims.claimed_at,
    coalesce((select max(created_at) from task_operations where task_id = tasks.id and kind = 'plan'), task_issue_claims.claimed_at),
    coalesce((select max(updated_at) from task_operations where task_id = tasks.id and kind = 'plan' and state in ('succeeded', 'failed', 'canceled')), task_issue_claims.claimed_at),
    coalesce((select max(greatest(created_at, coalesce(approved_at, created_at))) from task_planning_decisions where task_id = tasks.id), task_issue_claims.claimed_at),
    coalesce((select max(greatest(proposed_at, coalesce(decided_at, proposed_at))) from task_route_switches where task_id = tasks.id), task_issue_claims.claimed_at),
    coalesce((select max(chosen_at) from task_worktree_choices where task_id = tasks.id), task_issue_claims.claimed_at),
    coalesce((select max(v.captured_at) from task_artifact_versions v join task_artifacts a on a.id = v.artifact_id where a.task_id = tasks.id), task_issue_claims.claimed_at),
    coalesce((select max(updated_at) from task_session_plans where task_id = tasks.id), task_issue_claims.claimed_at),
    coalesce((select max(greatest(opened_at, coalesce(started_at, opened_at), coalesce(launch_failed_at, opened_at), coalesce(ended_at, opened_at))) from task_terminal_sessions where task_id = tasks.id), task_issue_claims.claimed_at),
    coalesce((select max(events.occurred_at) from task_terminal_sessions s cross join lateral (select max(occurred_at) as occurred_at from task_terminal_events where session_id = s.id) events where s.task_id = tasks.id), task_issue_claims.claimed_at),
    coalesce((select max(messages.occurred_at) from task_terminal_sessions s cross join lateral (select max(occurred_at) as occurred_at from task_terminal_messages where session_id = s.id) messages where s.task_id = tasks.id), task_issue_claims.claimed_at),
    coalesce((select max(greatest(started_at, updated_at, coalesce(ended_at, updated_at))) from task_review_cycles where task_id = tasks.id and kind = 'review'), task_issue_claims.claimed_at)
  )::text`.mapWith(String);
}
