import { randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import type { SeededProject, SeededUser } from "./seed";
import { FAKE_BOARD, IN_PROGRESS_OPTION_ID, boardItemIdFor } from "../fakeGithub/fakeBoard";
import { issueContentHash } from "./repositoryCredential";
import { retryOnDeadlock } from "./retryOnDeadlock";
import { seedTaskSetFiles, type SeededFile } from "./taskSetSeed";

const ISSUE_TITLE = "Trocar Entar por Entrar";
const DEFAULT_BODY = "Trocar 'Entar' por 'Entrar'";
const DEFAULT_ROUTE = "direct_execution";
const DEFAULT_ISSUE_NUMBER = 42;
const DEFAULT_WORKTREE_MODE = "checkout";
const PLANNING_REASONS = JSON.stringify(["Mudança pequena e isolada"]);
const GUARDED_TRIGGERS = [["task_planning_decisions", "task_planning_decision_immutable"], ["task_issue_snapshots", "task_issue_snapshots_immutable"], ["task_draft_revisions", "task_draft_revisions_append_only"]] as const;
const BEFORE_PLAN_OPERATIONS = ["task_worktree_choices", "task_map_contexts", "task_map_reconciliations", "task_map_links", "task_route_switches", "task_session_plans", "task_artifacts", "task_terminal_attachments", "task_terminal_sessions", "task_images", "task_planning_decisions", "task_issue_claims"] as const;
const AFTER_PLAN_OPERATIONS = ["task_issue_snapshots", "task_issue_sources", "task_publication_attempts", "task_operations", "task_draft_revisions"] as const;

export type SeededWork = { taskId: string; issueNumber: number; imageId: string };
export type ApprovedWorkOptions = { body?: string; route?: "direct_execution" | "prd" | "tech_spec"; worktree?: "worktree" | "checkout" | null; issueNumber?: number; planning?: "approved" | "review" };

export class WorkSeed {
  private readonly taskIds: string[] = [];

  constructor(private readonly sql: Sql) {}

  async approvedWork(project: SeededProject, operator: SeededUser, options: ApprovedWorkOptions = {}): Promise<SeededWork> {
    const { body = DEFAULT_BODY, route = DEFAULT_ROUTE, worktree = DEFAULT_WORKTREE_MODE, issueNumber = DEFAULT_ISSUE_NUMBER, planning = "approved" } = options;
    const issueUrl = `https://github.com/e2e/e2e/issues/${issueNumber}`;
    const taskId = randomUUID();
    const imageId = randomUUID();
    const sql = this.sql;
    const ids = { revision: randomUUID(), publishOperation: randomUUID(), publication: randomUUID(), source: randomUUID(), snapshot: randomUUID(), planOperation: randomUUID(), decision: randomUUID() };
    const [repository] = await sql`select github_repository_id as id, github_node_id as node from projects where id = ${project.id}`;
    const published = `${body}\n![print do erro](flow-image:${imageId})`;
    await sql`insert into tasks (id, project_id, author_user_id, repository_id, repository_node_id, status, version, title) values (${taskId}, ${project.id}, ${operator.id}, ${repository!.id}, ${repository!.node}, 'published', 1, 'Trocar Entar por Entrar')`;
    await sql`insert into task_draft_revisions (id, task_id, revision_number, canonical_draft, created_by_user_id) values (${ids.revision}, ${taskId}, 1, '{"title":"Trocar"}', ${operator.id})`;
    await sql`insert into task_operations (id, task_id, kind, state, initiated_session_id, base_task_version, base_revision_id) values (${ids.publishOperation}, ${taskId}, 'publish', 'succeeded', ${randomUUID()}, 1, ${ids.revision})`;
    await sql`insert into task_publication_attempts (id, task_id, operation_id, revision_id, publisher_user_id, publisher_github_id, repository_id, repository_node_id, approved_owner, approved_name, preview_hash, title_snapshot, body_snapshot, approval_session_id, outcome, issue_id, issue_node_id, issue_number, issue_url) values (${ids.publication}, ${taskId}, ${ids.publishOperation}, ${ids.revision}, ${operator.id}, ${operator.githubId}, ${repository!.id}, ${repository!.node}, 'e2e', 'e2e', ${"a".repeat(64)}, 'Trocar', ${published}, 'session', 'created', ${`${issueNumber}01`}, ${`I_${taskId}`}, ${issueNumber}, ${issueUrl})`;
    await sql`insert into task_issue_sources (id, task_id, project_id, repository_id, repository_node_id, issue_node_id, issue_number, issue_url, origin, publication_attempt_id) values (${ids.source}, ${taskId}, ${project.id}, ${repository!.id}, ${repository!.node}, ${`I_${taskId}`}, ${issueNumber}, ${issueUrl}, 'flow_dev', ${ids.publication})`;
    await sql`insert into task_issue_snapshots (id, source_id, task_id, revision, title, body_markdown, github_updated_at, content_hash, verified_at, origin, publication_attempt_id) values (${ids.snapshot}, ${ids.source}, ${taskId}, 1, ${ISSUE_TITLE}, ${published}, now(), ${issueContentHash({ repositoryId: repository!.id, issueNodeId: `I_${taskId}`, title: ISSUE_TITLE, bodyMarkdown: published })}, now(), 'flow_dev', ${ids.publication})`;
    await sql`update task_issue_sources set current_snapshot_id = ${ids.snapshot} where id = ${ids.source}`;
    await sql`insert into task_issue_claims (source_id, task_id, project_id, candidate_user_id, operator_user_id, state, board_node_id, board_item_id, status_field_id, option_id, source_snapshot_id, claimed_at) values (${ids.source}, ${taskId}, ${project.id}, ${operator.id}, ${operator.id}, 'claimed', ${FAKE_BOARD.nodeId}, ${boardItemIdFor(taskId)}, ${FAKE_BOARD.statusFieldId}, ${IN_PROGRESS_OPTION_ID}, ${ids.snapshot}, now())`;
    await sql`insert into task_operations (id, task_id, kind, state, initiated_session_id, base_task_version, source_format_version, source_snapshot_id, requester_user_id, input_hash) values (${ids.planOperation}, ${taskId}, 'plan', 'succeeded', ${randomUUID()}, 1, 2, ${ids.snapshot}, ${operator.id}, ${"b".repeat(64)})`;
    await sql`update tasks set planning_operation_id = ${ids.planOperation} where id = ${taskId}`;
    await sql`insert into task_planning_decisions (id, task_id, source_format_version, source_snapshot_id, requester_user_id, operation_id, execution_id, recommended_route, selected_route, decision_source, complexity, summary, reasons, uncertainties) values (${ids.decision}, ${taskId}, 2, ${ids.snapshot}, ${operator.id}, ${ids.planOperation}, ${randomUUID()}, ${route}, ${route}, 'AI', 'low', 'Resumo', ${PLANNING_REASONS}::text::jsonb, '[]'::jsonb)`;
    if (planning === "approved") await sql`update task_planning_decisions set status = 'approved', approved_by_user_id = ${operator.id}, approved_at = now() where id = ${ids.decision}`;
    await sql`update tasks set planning_status = ${planning}, planning_decision_id = ${ids.decision} where id = ${taskId}`;
    if (worktree) await sql`insert into task_worktree_choices (task_id, mode, chosen_by_user_id) values (${taskId}, ${worktree}, ${operator.id})`;
    await sql`insert into task_images (id, task_id, project_id, uploaded_by_user_id, content_type, byte_size, sha256, content) values (${imageId}, ${taskId}, ${project.id}, ${operator.id}, 'image/png', 11, ${"c".repeat(64)}, ${Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])})`;
    this.taskIds.push(taskId);
    return { taskId, issueNumber, imageId };
  }

  async specArtifact({ taskId, projectId }: { taskId: string; projectId: string }, { path, content }: SeededFile) {
    const sql = this.sql;
    const [artifact] = await sql`insert into task_artifacts (task_id, project_id, relative_path, latest_version) values (${taskId}, ${projectId}, ${path}, 1) returning id`;
    await sql`insert into task_artifact_versions (artifact_id, version, skill, content, sha256, byte_size, trigger) values (${artifact!.id}, 1, 'spec-writer', ${content}, ${"d".repeat(64)}, ${Buffer.byteLength(content)}, 'stop')`;
  }

  taskSet(work: { taskId: string; projectId: string }, files: SeededFile[]) {
    return seedTaskSetFiles(this.sql, { ...work, files });
  }

  track(taskId: string) {
    this.taskIds.push(taskId);
  }

  async cleanup() {
    for (const taskId of this.taskIds) await retryOnDeadlock(() => this.purge(taskId));
  }

  private async purge(taskId: string) {
    await this.sql.begin(async (sql) => {
      await sql`alter table task_operations drop constraint task_operations_task_publication_fk`;
      for (const [table, trigger] of GUARDED_TRIGGERS) await sql.unsafe(`alter table ${table} disable trigger ${trigger}`);
      await sql`update task_issue_sources set current_snapshot_id = null where task_id = ${taskId}`;
      await sql`update tasks set current_revision_id = null, active_operation_id = null, planning_operation_id = null, planning_decision_id = null where id = ${taskId}`;
      await sql`delete from task_session_plan_items where plan_id in (select id from task_session_plans where task_id = ${taskId})`;
      await sql`delete from task_review_cycles where task_id = ${taskId}`;
      await sql`delete from task_acceptance_criteria where task_id = ${taskId}`;
      await sql`delete from task_artifact_versions where artifact_id in (select id from task_artifacts where task_id = ${taskId})`;
      for (const table of BEFORE_PLAN_OPERATIONS) await sql`delete from ${sql(table)} where task_id = ${taskId}`;
      await sql`delete from task_operations where task_id = ${taskId} and kind = 'plan'`;
      for (const table of AFTER_PLAN_OPERATIONS) await sql`delete from ${sql(table)} where task_id = ${taskId}`;
      await sql`delete from tasks where id = ${taskId}`;
      for (const [table, trigger] of GUARDED_TRIGGERS) await sql.unsafe(`alter table ${table} enable trigger ${trigger}`);
      await sql.unsafe("alter table task_operations add constraint task_operations_task_publication_fk foreign key (task_id, publication_attempt_id) references task_publication_attempts (task_id, id) on delete restrict");
    });
  }
}
