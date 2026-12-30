import { afterEach, describe, expect, it } from "vitest";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { applyMigration } from "./database";
import { closeTaskFixture } from "./task-api-support";
import { world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

const MIGRATION = "0047_terminal_tracking_artifacts";
const ROLLBACK = `${MIGRATION}_rollback`;
const REVIEW_CYCLE_ROLLBACK = "0053_review_cycles_rollback";
const BASE_INTEGRATION_ROLLBACK = "0079_base_integrations_rollback";
const EXECUTION_REVIEW_ROLLBACK = "0070_execution_reviews_rollback";
const FIX_BATCH_ROLLBACK = "0063_review_fix_batches_rollback";
const CRITERIA_ROLLBACK = "0060_acceptance_criteria_rollback";
const QA_CYCLE_ROLLBACK = "0061_qa_cycles_rollback";

describe("0047 terminal tracking migration", () => {
  it("MIG-a keeps existing sessions opening and moves the failed launches to launch_failed", async () => {
    const { setup, decisionId } = await world();
    await applyMigration(setup.client, BASE_INTEGRATION_ROLLBACK);
    await applyMigration(setup.client, EXECUTION_REVIEW_ROLLBACK);
    await applyMigration(setup.client, FIX_BATCH_ROLLBACK);
    await applyMigration(setup.client, QA_CYCLE_ROLLBACK);
    await applyMigration(setup.client, CRITERIA_ROLLBACK);
    await applyMigration(setup.client, REVIEW_CYCLE_ROLLBACK);
    await applyMigration(setup.client, ROLLBACK);
    const normal = crypto.randomUUID();
    const failed = crypto.randomUUID();
    const insert = (id: string, failedAt: string | null) => setup.client`insert into task_terminal_sessions (id, task_id, project_id, user_id, planning_decision_id, route, request_key, checkout_path, dirty, launch_failed_at) values (${id}, ${setup.taskId}, ${setup.project.id}, ${setup.ownerId}, ${decisionId}, 'tech_spec', ${crypto.randomUUID()}, '/work/shop', false, ${failedAt})`;
    await insert(normal, null);
    await insert(failed, new Date().toISOString());
    await applyMigration(setup.client, MIGRATION);
    await applyMigration(setup.client, "0053_review_cycles");
    await applyMigration(setup.client, "0060_acceptance_criteria");
    await applyMigration(setup.client, "0061_qa_cycles");
    await applyMigration(setup.client, "0063_review_fix_batches");
    await applyMigration(setup.client, "0070_execution_reviews");
    await applyMigration(setup.client, "0079_base_integrations");
    const rows = await setup.database.select().from(taskTerminalSessions);
    const byId = new Map(rows.map((row) => [row.id, row]));
    expect(byId.get(normal)).toMatchObject({ status: "opening", droppedEvents: 0, tokenHash: null });
    expect(byId.get(failed)).toMatchObject({ status: "launch_failed", droppedEvents: 0, tokenHash: null });
  });

  it("MIG-e removes the new tables and columns on rollback and applies again", async () => {
    const { setup } = await world();
    await applyMigration(setup.client, BASE_INTEGRATION_ROLLBACK);
    await applyMigration(setup.client, EXECUTION_REVIEW_ROLLBACK);
    await applyMigration(setup.client, FIX_BATCH_ROLLBACK);
    await applyMigration(setup.client, QA_CYCLE_ROLLBACK);
    await applyMigration(setup.client, CRITERIA_ROLLBACK);
    await applyMigration(setup.client, REVIEW_CYCLE_ROLLBACK);
    await applyMigration(setup.client, ROLLBACK);
    const tables = await setup.client`select table_name from information_schema.tables where table_name in ('task_terminal_events','task_artifacts','task_artifact_versions')`;
    expect(tables).toHaveLength(0);
    const columns = await setup.client`select column_name from information_schema.columns where table_name = 'task_terminal_sessions' and column_name in ('status','token_hash','claude_session_id','end_reason','active_skill','dropped_events','started_at','ended_at','last_capture_at')`;
    expect(columns).toHaveLength(0);
    await applyMigration(setup.client, MIGRATION);
    await applyMigration(setup.client, "0053_review_cycles");
    await applyMigration(setup.client, "0060_acceptance_criteria");
    await applyMigration(setup.client, "0061_qa_cycles");
    await applyMigration(setup.client, "0063_review_fix_batches");
    await applyMigration(setup.client, "0070_execution_reviews");
    await applyMigration(setup.client, "0079_base_integrations");
    const restored = await setup.client`select table_name from information_schema.tables where table_name in ('task_terminal_events','task_artifacts','task_artifact_versions')`;
    expect(restored).toHaveLength(3);
  });
});
