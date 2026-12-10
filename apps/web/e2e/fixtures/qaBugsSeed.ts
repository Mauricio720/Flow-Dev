import { createHash, randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import { solidPng } from "./pngImage";
import { SEEDED_QA_ROUNDS } from "./qaBugsDocuments";
import type { SeededUser } from "./seed";

export const CAPTURE_SIZE = { width: 800, height: 500 };

const QA_HOST = "e2e-qa-host";
const QA_FOLDER = "docs/specs/login";
const QA_SKILL = "qa-execution";

type Work = { taskId: string; projectId: string };
type SeededRound = (typeof SEEDED_QA_ROUNDS)[number];
type DocumentInput = { work: Work; round: SeededRound; document: { path: string; markdown: string } };

const sha256 = (content: string | Buffer) => createHash("sha256").update(content).digest("hex");

async function seedCycle(sql: Sql, work: Work, operator: SeededUser) {
  const [cycle] = await sql`insert into task_review_cycles (task_id, project_id, host_id, started_by, request_key, reviewer_agent, reviewer_model, reviewer_effort, executor_agent, executor_model, executor_effort, tasks_folder, partial, state, kind, step_role, round) values (${work.taskId}, ${work.projectId}, ${QA_HOST}, ${operator.id}, ${randomUUID()}, 'claude', 'opus', 'max', 'claude', 'opus', 'max', ${QA_FOLDER}, false, 'approved', 'qa', 'qa', ${SEEDED_QA_ROUNDS.length}) returning id`;
  return cycle!.id as string;
}

async function seedDocument(sql: Sql, { work, round, document }: DocumentInput) {
  const [artifact] = await sql`insert into task_artifacts (task_id, project_id, relative_path, latest_version) values (${work.taskId}, ${work.projectId}, ${document.path}, ${round.number}) on conflict (task_id, relative_path) do update set latest_version = excluded.latest_version returning id`;
  const [version] = await sql`insert into task_artifact_versions (artifact_id, version, skill, content, sha256, byte_size, trigger, captured_at) values (${artifact!.id}, ${round.number}, ${QA_SKILL}, ${document.markdown}, ${sha256(document.markdown)}, ${Buffer.byteLength(document.markdown)}, 'stop', ${round.capturedAt}) returning id`;
  return version!.id as string;
}

async function seedImages(sql: Sql, work: Work, input: { roundId: string; paths: string[] }) {
  const content = solidPng(CAPTURE_SIZE.width, CAPTURE_SIZE.height);
  for (const path of input.paths) await sql`insert into task_qa_images (round_id, task_id, project_id, source_path, content_type, byte_size, sha256, content) values (${input.roundId}, ${work.taskId}, ${work.projectId}, ${path}, 'image/png', ${content.length}, ${sha256(content)}, ${content})`;
}

async function seedRound(sql: Sql, work: Work, input: { cycleId: string; round: SeededRound }) {
  const { cycleId, round } = input;
  for (const document of round.bugs) await seedDocument(sql, { work, round, document });
  const reportVersionId = await seedDocument(sql, { work, round, document: round.report });
  const [row] = await sql`insert into task_review_rounds (cycle_id, number, verdict, report_path, report_version_id, reviewed_at) values (${cycleId}, ${round.number}, ${round.verdict}, ${round.report.path}, ${reportVersionId}, ${round.reviewedAt}) returning id`;
  await seedImages(sql, work, { roundId: row!.id, paths: round.imagePaths });
}

export async function seedQaBugsCycle(sql: Sql, work: Work, operator: SeededUser) {
  const cycleId = await seedCycle(sql, work, operator);
  for (const round of SEEDED_QA_ROUNDS) await seedRound(sql, work, { cycleId, round });
}
