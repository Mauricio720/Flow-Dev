import { readFile } from "node:fs/promises";
import type postgres from "postgres";

const BASE_MIGRATIONS = ["0000_catalog", "0001_auth_access"];
const REPOSITORY_MIGRATIONS = ["0002_repository_expansion", "0003_repository_constraints"];
const FEATURE_MIGRATIONS = ["0004_wealthy_groot", "0005_daily_agent_brand", "0006_complex_gladiator", "0007_brief_loki", "0008_great_agent_brand", "0009_material_maelstrom", "0010_fast_microbe", "0011_petite_the_renegades", "0012_steady_planning", "0013_spec_workflow", "0014_software_configuration", "0015_task_execution_flow", "0016_unified_spec_packages", "0017_task_execution_feedback", "0018_assigned_issue_sources", "0019_source_aware_planning", "0020_local_workspace_target", "0021_local_companion", "0022_local_machine_revocation", "0023_local_machine_heartbeat_key", "0024_local_request_keys", "0025_local_command_transport", "0026_brainy_sheva_callister", "0027_harsh_randall_flagg", "0028_ordinary_ego", "0029_local_link_requests", "0030_local_loop_catalog", "0031_direct_execution_action", "0032_action_operator_conclusion", "0033_open_worktree_command", "0034_pull_request_action", "0036_issue_deletion", "0037_task_images", "0038_superseded_flow_actions", "0039_deterministic_execution_mode", "0040_deterministic_implementation", "0041_deterministic_review", "0042_deterministic_qa", "0043_message_images", "0044_spec_author_guidance", "0045_project_agent_settings", "0046_terminal_execution", "0047_terminal_tracking_artifacts", "0048_session_interaction", "0049_session_preparation", "0050_session_plans", "0051_codex_sessions", "0053_review_cycles", "0054_ready_assignment", "0055_route_switches", "0056_worktree_choices", "0057_agent_accounts", "0058_session_plan_runs", "0059_task_publications", "0060_acceptance_criteria", "0061_qa_cycles", "0063_review_fix_batches", "0064_notifications", "0065_notification_channels", "0066_manual_test_guides", "0067_manual_test_trigger_cutoff", "0068_notification_alerts", "0069_usage_limits", "0070_execution_reviews", "0072_pdf_attachments", "0073_regression_cycles", "0074_account_failover", "0075_work_machines", "0076_comprehension", "0077_comprehension_stages", "0078_task_automations", "0079_base_integrations", "0080_application_map", "0082_task_map_links", "0083_task_map_entity_acceptance", "0084_map_work_cycle"];

export async function applyMigration(client: postgres.Sql, name: string) {
  const sql = await readFile(new URL(`../drizzle/${name}.sql`, import.meta.url), "utf8");
  await client.begin(async (tx) => { await tx.unsafe(sql); });
}

export async function applyBaseMigrations(client: postgres.Sql) {
  for (const migration of BASE_MIGRATIONS) await applyMigration(client, migration);
}

export async function applyCurrentMigrations(client: postgres.Sql, stopBefore?: string) {
  await client`DELETE FROM projects`;
  for (const migration of REPOSITORY_MIGRATIONS) await applyMigration(client, migration);
  for (const migration of FEATURE_MIGRATIONS) {
    if (migration === stopBefore) return;
    await applyMigration(client, migration);
  }
}

export async function applyMigrationsAfter(client: postgres.Sql, name: string) {
  for (const migration of FEATURE_MIGRATIONS.slice(FEATURE_MIGRATIONS.indexOf(name) + 1)) await applyMigration(client, migration);
}
