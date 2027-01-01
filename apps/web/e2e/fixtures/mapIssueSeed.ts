import { randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import { FAKE_BOARD, IN_PROGRESS_OPTION_ID, boardItemIdFor } from "../fakeGithub/fakeBoard";
import { MapSeed } from "./mapSeed";
import { issueContentHash } from "./repositoryCredential";
import type { SeededProject, SeededUser } from "./seed";

const IMPORTED_TITLE = "Cupom some do carrinho";
const IMPORTED_BODY = "O cupom aplicado desaparece ao recarregar o carrinho.";
export const IMPORTED_ISSUE_NUMBER = 43;
export const DRAFT_TITLE = "Guardar o cupom aplicado";
const DRAFT = JSON.stringify({ title: DRAFT_TITLE, context: "O cupom some ao recarregar", objective: "Manter o cupom no pedido", constraints: [], relevantContext: [], productConsiderations: [], references: [], mapTargets: [], priorityPoints: null, labels: [] });

type Ids = { project: SeededProject; user: SeededUser; taskId: string };

export class MapIssueSeed {
  constructor(private readonly sql: Sql) {}

  async bank(projectId: string) {
    const { backendId } = await new MapSeed(this.sql).shop(projectId);
    const [map] = await this.sql`select id from project_maps where project_id = ${projectId}`;
    const [bank] = await this.sql`insert into map_entities (map_id, parent_id, type, name) values (${map!.id}, ${backendId}, 'database', 'Banco') returning id`;
    await this.sql`insert into map_positions (view, entity_id, x, y) values ('system_design', ${bank!.id}, 400, 0)`;
    return { backendId, bankId: bank!.id as string };
  }

  async draftWithoutTarget(project: SeededProject, user: SeededUser) {
    const taskId = randomUUID();
    const revisionId = randomUUID();
    const repository = await this.repository(project.id);
    await this.sql`insert into tasks (id, project_id, author_user_id, repository_id, repository_node_id, status, version, title, requires_map_target) values (${taskId}, ${project.id}, ${user.id}, ${repository.id}, ${repository.node}, 'draft_ready', 1, ${DRAFT_TITLE}, true)`;
    await this.sql`insert into task_draft_revisions (id, task_id, revision_number, canonical_draft, created_by_user_id) values (${revisionId}, ${taskId}, 1, ${DRAFT}::text::jsonb, ${user.id})`;
    await this.sql`update tasks set current_revision_id = ${revisionId} where id = ${taskId}`;
    await this.sql`insert into task_messages (task_id, sequence, role, kind, content) values (${taskId}, 1, 'user', 'intent', ${DRAFT_TITLE})`;
    return taskId;
  }

  async importedWork(project: SeededProject, operator: SeededUser) {
    const ids = { project, user: operator, taskId: randomUUID() };
    const source = await this.importedSource(ids);
    await this.sql`insert into task_issue_claims (source_id, task_id, project_id, candidate_user_id, operator_user_id, state, board_node_id, board_item_id, status_field_id, option_id, source_snapshot_id, claimed_at) values (${source.sourceId}, ${ids.taskId}, ${project.id}, ${operator.id}, ${operator.id}, 'claimed', ${FAKE_BOARD.nodeId}, ${boardItemIdFor(ids.taskId)}, ${FAKE_BOARD.statusFieldId}, ${IN_PROGRESS_OPTION_ID}, ${source.snapshotId}, now())`;
    return ids.taskId;
  }

  private async importedSource({ project, taskId }: Ids) {
    const sourceId = randomUUID();
    const snapshotId = randomUUID();
    const repository = await this.repository(project.id);
    const issueNodeId = `I_${taskId}`;
    const hash = issueContentHash({ repositoryId: repository.id, issueNodeId, title: IMPORTED_TITLE, bodyMarkdown: IMPORTED_BODY });
    await this.sql`insert into tasks (id, project_id, origin, repository_id, repository_node_id, status, version, title) values (${taskId}, ${project.id}, 'external', ${repository.id}, ${repository.node}, 'imported', 1, ${IMPORTED_TITLE})`;
    await this.sql`insert into task_issue_sources (id, task_id, project_id, repository_id, repository_node_id, issue_node_id, issue_number, issue_url, origin) values (${sourceId}, ${taskId}, ${project.id}, ${repository.id}, ${repository.node}, ${issueNodeId}, ${IMPORTED_ISSUE_NUMBER}, ${`https://github.com/e2e/e2e/issues/${IMPORTED_ISSUE_NUMBER}`}, 'external')`;
    await this.sql`insert into task_issue_snapshots (id, source_id, task_id, revision, title, body_markdown, github_updated_at, content_hash, verified_at, origin) values (${snapshotId}, ${sourceId}, ${taskId}, 1, ${IMPORTED_TITLE}, ${IMPORTED_BODY}, now(), ${hash}, now(), 'external')`;
    await this.sql`update task_issue_sources set current_snapshot_id = ${snapshotId} where id = ${sourceId}`;
    return { sourceId, snapshotId };
  }

  private async repository(projectId: string) {
    const [row] = await this.sql`select github_repository_id as id, github_node_id as node from projects where id = ${projectId}`;
    return { id: row!.id as string, node: row!.node as string };
  }
}
