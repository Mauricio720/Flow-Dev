export type TaskErrorReason =
  | "blank_message" | "input_limit" | "input_capacity" | "invalid_cursor" | "refinement_pending" | "session_required" | "invalid_input"
  | "project_unavailable" | "task_unavailable" | "author_required"
  | "task_complete" | "operation_active" | "revision_conflict" | "generation_not_failed"
  | "request_key_reused" | "invalid_request_key" | "invalid_draft"
  | "unsafe_source" | "invalid_field_path" | "stale_proposal"
  | "map_target_required" | "map_target_removed" | "map_target_invalid" | "map_entity_refused" | "map_link_last" | "map_link_conflict"
  | "map_guide_invalid" | "map_decision_conflict" | "map_proposal_outdated" | "map_reconciliation_incomplete"
  | "preview_not_ready" | "preview_changed" | "repository_archived"
  | "issues_disabled" | "repository_authorization_needed" | "destination_unavailable" | "identity_mismatch"
  | "issue_permission_denied" | "ready_board_missing" | "ready_status_missing" | "assign_permission_denied" | "attempt_not_uncertain" | "wrong_attempt"
  | "invalid_stored_content" | "service_unavailable" | "stale_execution" | "content_rejected"
  | "invalid_agent_output" | "invalid_agent_source" | "invalid_agent_activity" | "execution_mismatch" | "generation_timeout"
  | "invalid_path" | "invalid_query" | "unsupported_context" | "context_limit"
  | "capability_invalid" | "access_revoked" | "tool_key_reused"
  | "capture_active" | "capture_expired" | "capture_invalid" | "invalid_audio"
  | "audio_too_large" | "unsupported_audio_type" | "transcription_capacity" | "provider_rate_limited"
  | "provider_unavailable" | "provider_usage_limit" | "invalid_provider_response" | "no_speech"
  | "transcription_timeout" | "origin_denied" | "transcription_unconfigured"
  | "publication_required" | "planning_input_limit" | "planning_invalid_output" | "planning_conflict" | "planning_unconfigured"
  | "planning_execution_mismatch" | "planning_provider_unavailable" | "planning_rate_limited" | "planning_capacity" | "planning_exists"
  | "planning_retry_required" | "planning_not_failed" | "planning_approved" | "replan_unavailable" | "planning_not_ready" | "decision_unavailable"
  | "planning_deadline" | "planning_access_revoked" | "planning_timeout"
  | "admin_required" | "operator_required" | "claim_unresolved" | "issue_ineligible" | "board_status_changed"
  | "source_changed" | "work_unavailable" | "deletion_fenced"
  | "local_agent_unavailable" | "agent_settings_invalid" | "planning_local_agent_unavailable" | "planning_agent_settings_invalid"
  | "planning_not_approved" | "checkout_missing" | "checkout_invalid" | "skill_missing" | "claude_unavailable" | "session_service_offline" | "terminal_disabled" | "session_already_active" | "prompt_invalid" | "attachment_missing" | "attachment_limit"
  | "session_control_denied" | "session_not_active" | "request_closed" | "request_answered" | "message_invalid" | "answer_incomplete" | "answer_invalid" | "decision_not_offered" | "secret_delivery_failed" | "telegram_secret_answer" | "telegram_answer_too_long" | "telegram_answer_empty"
  | "image_too_large" | "unsupported_image_type" | "pdf_too_large" | "pdf_too_long" | "pdf_unreadable" | "pdf_reader_unavailable" | "artifact_unavailable" | "image_limit" | "image_unavailable" | "image_permission_denied" | "attachment_unavailable"
  | "plan_conflict" | "plan_invalid_order" | "plan_task_unknown" | "plan_task_duplicated" | "plan_item_started" | "plan_limits" | "plan_after_order" | "plan_run_session_empty" | "plan_run_nothing_to_start" | "plan_run_active" | "plan_run_state" | "task_set_unavailable" | "plan_control_denied" | "choice_invalid" | "agent_unavailable" | "model_unavailable" | "plan_item_blocked" | "plan_item_not_ready" | "spec_not_found" | "review_action_invalid" | "review_cycle_active" | "review_cycle_changed" | "review_tasks_incomplete" | "review_sessions_open" | "review_criteria_missing" | "qa_gate_closed" | "qa_cycle_active" | "qa_cycle_changed" | "qa_sessions_open" | "regression_cycle_active" | "regression_gate_closed" | "regression_cycle_changed"
  | "route_switch_decided" | "route_switch_not_found" | "execution_review_decided" | "execution_review_not_found" | "review_direct_in_execution"
  | "criteria_decided" | "criteria_changed" | "criteria_adjustment_required" | "criteria_not_found"
  | "worktree_choice_required" | "worktree_choice_locked" | "worktree_folder_conflict" | "worktree_branch_busy" | "worktree_failed"
  | "publication_unavailable" | "publication_base_invalid" | "publication_base_conflict" | "publication_base_unavailable" | "publication_folder_busy" | "publication_branch_exists" | "publication_branch_failed" | "publication_origin_unrecorded" | "work_closed" | "worktree_remove_blocked"
  | "account_not_owned" | "account_removed" | "work_on_other_machine" | "machine_remote_unavailable" | "machine_transfer_active" | "machine_changed" | "machine_branch_missing" | "machine_branch_diverged"
  | "automation_unavailable" | "automation_active" | "automation_changed" | "automation_stage_started" | "automation_config_invalid" | "automation_running";

export class TaskError extends Error {
  constructor(readonly reason: TaskErrorReason, readonly fieldErrors?: Record<string, string>, cause?: unknown, readonly retryAfterSeconds?: number) {
    super(reason, cause === undefined ? undefined : { cause });
    this.name = "TaskError";
  }
}
