import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { issueDeletionFixture, closeIssueDeletion, resetIssueDeletion, type IssueDeletionFixture } from "./issue-deletion-support";
import { seedSpecFlowTask } from "./issue-deletion-seed";
import { ISSUE_41 } from "./issue-deletion-world";

let f: IssueDeletionFixture;
beforeAll(async () => { f = await issueDeletionFixture(); });
beforeEach(() => resetIssueDeletion(f));
afterAll(closeIssueDeletion);

const CRITERIA_PATH = "docs/specs/login-sem-senha/criterios.md";

async function countWhere(table: string, column: string, value: string): Promise<number> {
  const rows = await f.client`select count(*)::int as count from ${f.client(table)} where ${f.client(column)} = ${value}`;
  return Number(rows[0]?.count ?? 0);
}

async function seedCriteria(taskId: string) {
  const [decision] = await f.client`select id from task_planning_decisions where task_id = ${taskId}`;
  const [pendingSession, approvedSession] = await f.client`insert into task_terminal_sessions (task_id, project_id, user_id, planning_decision_id, route, request_key, checkout_path, dirty) values (${taskId}, ${f.project.id}, ${f.member.id}, ${decision!.id}, 'direct_execution', ${crypto.randomUUID()}, '/work/shop', false), (${taskId}, ${f.project.id}, ${f.member.id}, ${decision!.id}, 'direct_execution', ${crypto.randomUUID()}, '/work/shop', false) returning id`;
  const [artifact] = await f.client`insert into task_artifacts (task_id, project_id, relative_path, latest_version) values (${taskId}, ${f.project.id}, ${CRITERIA_PATH}, 1) returning id`;
  await f.client`insert into task_artifact_versions (artifact_id, version, skill, session_id, content, sha256, byte_size, trigger) values (${artifact!.id}, 1, 'direct-executor', ${approvedSession!.id}, 'CA-01', ${"a".repeat(64)}, 5, 'stop')`;
  await f.client`insert into task_acceptance_criteria (task_id, planning_decision_id, session_id, path, artifact_id, artifact_version) values (${taskId}, ${decision!.id}, ${pendingSession!.id}, ${CRITERIA_PATH}, ${artifact!.id}, 1)`;
  const [approved] = await f.client`insert into task_acceptance_criteria (task_id, planning_decision_id, session_id, path, artifact_id, artifact_version, status, decided_by_user_id, decided_at, decision_request_key) values (${taskId}, ${decision!.id}, ${approvedSession!.id}, ${CRITERIA_PATH}, ${artifact!.id}, 1, 'approved', ${f.member.id}, now(), ${crypto.randomUUID()}) returning id`;
  const [cycle] = await f.client`insert into task_review_cycles (task_id, project_id, host_id, started_by, request_key, reviewer_agent, reviewer_model, reviewer_effort, executor_agent, executor_model, executor_effort, tasks_folder, partial, state, basis, criteria_id) values (${taskId}, ${f.project.id}, 'host', ${f.member.id}, ${crypto.randomUUID()}, 'claude', 'opus', 'max', 'claude', 'opus', 'max', 'docs/specs/login-sem-senha', false, 'approved', 'criteria', ${approved!.id}) returning id`;
  await f.client`insert into task_review_rounds (cycle_id, number, verdict) values (${cycle!.id}, 1, 'approved')`;
}

describe("issueDeletion acceptance criteria", () => {
  it("V-15a deletes the proposals and the review cycles that point to them with the Issue", async () => {
    const spec = await seedSpecFlowTask(f.database, f.client, { projectId: f.project.id, authorId: f.member.id, messageCount: 3 });
    await seedCriteria(spec.task);
    f.world.issue = { ...ISSUE_41, nodeId: "I_fixture_41", number: 41 };
    const preview = await f.caller(f.member.id).preview({ kind: "task", projectId: f.project.id, taskId: spec.task });
    await f.caller(f.member.id).start({ target: { kind: "task", projectId: f.project.id, taskId: spec.task }, fingerprint: preview.fingerprint, requestKey: crypto.randomUUID() });
    await f.drain();
    const [operation] = await f.client`select state from issue_deletion_operations where task_id = ${spec.task}`;
    expect(operation?.state).toBe("completed");
    expect(await countWhere("task_acceptance_criteria", "task_id", spec.task)).toBe(0);
    expect(await countWhere("task_review_cycles", "task_id", spec.task)).toBe(0);
    expect(await countWhere("tasks", "id", spec.task)).toBe(0);
  });
});
