import { sql } from "drizzle-orm";
import type { Database } from "../../client";

const DELETE_BLOCKING_TRIGGERS: Record<string, string> = {
  task_messages: "task_messages_append_only",
  task_draft_revisions: "task_draft_revisions_append_only",
  task_command_receipts: "task_command_receipts_append_only",
  task_evidence: "task_evidence_append_only",
  task_tool_activity: "task_tool_activity_append_only",
  task_planning_decisions: "task_planning_decision_immutable",
  task_spec_workflows: "task_spec_workflow_update_guard",
  task_spec_approvals: "task_spec_approvals_immutable",
  task_spec_documents: "task_spec_documents_immutable",
  task_spec_events: "task_spec_events_immutable",
  task_spec_packages: "task_spec_package_update_guard",
  task_unified_package_files: "task_unified_package_files_immutable",
  task_unified_package_approvals: "task_unified_package_approvals_immutable",
  task_issue_snapshots: "task_issue_snapshots_immutable",
};

export async function toggleDeleteGuards(database: Database, action: "DISABLE" | "ENABLE") {
  for (const [table, trigger] of Object.entries(DELETE_BLOCKING_TRIGGERS)) {
    await database.execute(sql.raw(`ALTER TABLE ${table} ${action} TRIGGER ${trigger}`));
  }
}
