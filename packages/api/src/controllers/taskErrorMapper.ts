import { TRPCError } from "@trpc/server";
import { ProjectUnavailableError } from "../application/services/access/projectAccessService";
import { RepositoryAuthorizationNeededError, RepositoryRateLimitedError } from "../application/github/repositoryErrors";
import { RepositoryArchivedError, RepositoryForbiddenError, RepositoryIdentityMismatchError, RepositoryNotFoundError, RepositoryUnavailableError } from "../application/github/repositoryErrors";
import { TaskError } from "../application/services/tasks/taskErrors";
import { MapReconciliationError } from "../application/services/map-reconciliation/mapReconciliationService";
import { AssignedIssueError } from "../application/services/assigned-issues/assignedIssueErrors";
import { sessionErrorCode } from "../application/services/terminal/sessionErrorCatalog";
import { terminalErrorCode } from "../application/services/terminal/terminalErrorCatalog";
import { planErrorCode } from "../application/services/tasks-set/planErrorCatalog";
import { worktreeErrorCode } from "../application/services/worktrees/worktreeErrorCatalog";
import { machineErrorCode } from "../application/services/machines/machineErrorCatalog";
import { automationErrorCode } from "../application/services/automation/automationErrorCatalog";

import { taskErrorMessage } from "../application/services/tasks/taskErrorMessage";

export function mapTaskError(error: unknown): never {
  if (error instanceof TRPCError) throw error;
  const taskError = normalizeTaskError(error);
  throw new TRPCError({ code: taskErrorCode(taskError.reason), message: taskErrorMessage(taskError.reason, taskError.fieldErrors), cause: taskError });
}

export function normalizeTaskError(error: unknown) {
  if (error instanceof TaskError) return error;
  if (error instanceof MapReconciliationError) return new TaskError(mapReconciliationReason(error.code), undefined, error);
  const reconciliationReason = reconciliationErrorReason(error);
  if (reconciliationReason) return new TaskError(reconciliationReason, undefined, error);
  if (error instanceof AssignedIssueError) return new TaskError(error.reason as TaskError["reason"], undefined, error, error.retryAfterSeconds);
  if (error instanceof ProjectUnavailableError) return new TaskError("project_unavailable", undefined, error);
  if (error instanceof RepositoryAuthorizationNeededError) return new TaskError("repository_authorization_needed", undefined, error);
  if (error instanceof RepositoryArchivedError) return new TaskError("repository_archived", undefined, error);
  if (error instanceof RepositoryIdentityMismatchError) return new TaskError("identity_mismatch", undefined, error);
  if (error instanceof RepositoryForbiddenError) return new TaskError("issue_permission_denied", undefined, error);
  if (error instanceof RepositoryNotFoundError) return new TaskError("destination_unavailable", undefined, error);
  if (error instanceof RepositoryUnavailableError) return new TaskError("provider_unavailable", undefined, error);
  if (error instanceof RepositoryRateLimitedError) return new TaskError("provider_rate_limited", undefined, error, error.retryAfterSeconds);
  return new TaskError("service_unavailable", undefined, error);
}

function reconciliationErrorReason(error: unknown): TaskError["reason"] | null {
  if (!error || typeof error !== "object" || !("code" in error)) return null;
  const code = (error as { code: unknown }).code;
  if (code === "map_proposal_outdated") return "map_proposal_outdated";
  if (code === "map_reconciliation_incomplete") return "map_reconciliation_incomplete";
  return null;
}

function mapReconciliationReason(code: MapReconciliationError["code"]): TaskError["reason"] {
  if (code === "map_decision_invalid") return "invalid_input";
  if (code === "map_decision_conflict") return "map_decision_conflict";
  if (code === "map_proposal_outdated") return "map_proposal_outdated";
  if (code === "map_reconciliation_incomplete") return "map_reconciliation_incomplete";
  return "operation_active";
}

function taskErrorCode(reason: TaskError["reason"]): "BAD_REQUEST" | "CONFLICT" | "FORBIDDEN" | "NOT_FOUND" | "PRECONDITION_FAILED" | "INTERNAL_SERVER_ERROR" | "UNAUTHORIZED" | "TOO_MANY_REQUESTS" {
  if (reason === "session_required") return "UNAUTHORIZED";
  const terminalCode = terminalErrorCode(reason) ?? sessionErrorCode(reason) ?? planErrorCode(reason) ?? worktreeErrorCode(reason) ?? machineErrorCode(reason) ?? automationErrorCode(reason);
  if (terminalCode) return terminalCode;
  if (reason === "review_cycle_active" || reason === "review_cycle_changed") return "CONFLICT";
  if (reason === "review_tasks_incomplete" || reason === "review_sessions_open" || reason === "review_criteria_missing") return "PRECONDITION_FAILED";
  if (reason === "review_action_invalid") return "BAD_REQUEST";
  if (["qa_cycle_active", "qa_cycle_changed", "review_cycle_active", "regression_cycle_active", "regression_cycle_changed"].includes(reason)) return "CONFLICT";
  if (["qa_sessions_open", "qa_gate_closed", "regression_gate_closed", "review_direct_in_execution"].includes(reason)) return "PRECONDITION_FAILED";
  if (["map_target_required", "map_target_removed", "map_entity_refused", "map_link_last"].includes(reason)) return "PRECONDITION_FAILED";
  if (reason === "map_guide_invalid") return "BAD_REQUEST";
  if (["map_decision_conflict", "map_proposal_outdated"].includes(reason)) return "CONFLICT";
  if (reason === "map_reconciliation_incomplete") return "PRECONDITION_FAILED";
  if (reason === "map_link_conflict") return "CONFLICT";
  if (reason === "publication_unavailable") return "PRECONDITION_FAILED";
  if (reason === "publication_base_invalid") return "BAD_REQUEST";
  if (reason === "publication_base_conflict") return "PRECONDITION_FAILED";
  if (reason === "publication_base_unavailable") return "PRECONDITION_FAILED";
  if (reason === "publication_folder_busy" || reason === "publication_branch_exists") return "CONFLICT";
  if (reason === "publication_branch_failed" || reason === "publication_origin_unrecorded") return "PRECONDITION_FAILED";
  if (reason === "provider_rate_limited" || reason === "planning_capacity" || reason === "planning_rate_limited") return "TOO_MANY_REQUESTS";
  if (["task_unavailable", "project_unavailable", "decision_unavailable", "work_unavailable", "artifact_unavailable"].includes(reason)) return "NOT_FOUND";
  if (["author_required", "access_revoked", "admin_required", "operator_required"].includes(reason)) return "FORBIDDEN";
  if (["claim_unresolved", "issue_ineligible", "board_status_changed", "source_changed"].includes(reason)) return "PRECONDITION_FAILED";
  if (["revision_conflict", "operation_active", "request_key_reused", "task_complete", "stale_proposal", "capture_active", "capture_expired", "attempt_not_uncertain", "refinement_pending", "generation_not_failed", "stale_execution", "planning_conflict", "planning_exists", "planning_retry_required", "planning_not_failed", "planning_approved", "planning_not_ready", "replan_unavailable", "deletion_fenced"].includes(reason)) return "CONFLICT";
  if (["repository_archived", "issues_disabled", "repository_authorization_needed", "destination_unavailable", "identity_mismatch", "issue_permission_denied", "ready_board_missing", "ready_status_missing", "assign_permission_denied", "image_permission_denied", "image_unavailable", "attachment_unavailable", "preview_not_ready", "preview_changed", "publication_required"].includes(reason)) return "PRECONDITION_FAILED";
  if (["service_unavailable", "provider_unavailable", "invalid_provider_response", "invalid_stored_content", "planning_unconfigured", "planning_invalid_output", "planning_execution_mismatch", "planning_provider_unavailable", "planning_deadline", "planning_access_revoked"].includes(reason)) return "INTERNAL_SERVER_ERROR";
  return "BAD_REQUEST";
}
