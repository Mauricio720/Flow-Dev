import { afterEach, describe, expect, it } from "vitest";
import { taskQaImages, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { eq } from "drizzle-orm";
import { closeTaskFixture } from "./task-api-support";
import { world, sessionValues } from "./terminal-tracking-support";
import { applyMigration } from "./database";

afterEach(closeTaskFixture);

function cycleValues(context: Awaited<ReturnType<typeof world>>, overrides: Record<string, unknown> = {}) {
  return { taskId: context.setup.taskId, projectId: context.setup.project.id, hostId: "host-test", startedBy: context.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/qa", partial: false, ...overrides } as never;
}

async function violated(operation: Promise<unknown>) {
  try {
    await operation;
    return null;
  } catch (error) {
    return (error as { cause?: { constraint_name?: string } }).cause?.constraint_name ?? "other";
  }
}

describe("0061 QA cycle migration", () => {
  it("V-13a preserves legacy purposes and task execution tables while adding QA cycle roles", async () => {
    const context = await world();
    const { setup, decisionId } = context;
    const [legacy] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { state: "approved" })).returning();
    const [qa] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "qa", stepRole: "qa_plan" })).returning();
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "qa" })).returning();
    const legacyKind = await setup.database.select({ kind: taskReviewCycles.kind }).from(taskReviewCycles).where(eq(taskReviewCycles.id, legacy!.id));
    const tables = await setup.client`select to_regclass('task_execution_plans') as plans, to_regclass('task_execution_runs') as runs, to_regclass('task_execution_actions') as actions`;
    const activeCollision = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { requestKey: crypto.randomUUID() })).then(() => null, (error: { cause?: { constraint_name?: string } }) => error.cause?.constraint_name);
    expect({ legacyKind: legacyKind[0]!.kind, qaKind: qa!.kind, qaRole: qa!.stepRole, purpose: session!.purpose, tables: tables[0] }).toEqual({ legacyKind: "review", qaKind: "qa", qaRole: "qa_plan", purpose: "qa", tables: { plans: "task_execution_plans", runs: "task_execution_runs", actions: "task_execution_actions" } });
    expect(activeCollision).toBe("task_review_cycles_task_active_unique");
  });

  it("V-13b rejects invalid cycle kinds, roles, and session purposes", async () => {
    const context = await world();
    const { setup, decisionId } = context;
    const insertCycle = (overrides: Record<string, unknown>) => setup.database.insert(taskReviewCycles).values(cycleValues(context, { state: "approved", ...overrides }));
    expect(await violated(insertCycle({ kind: "other" }))).toBe("task_review_cycles_kind_check");
    expect(await violated(insertCycle({ stepRole: "other" }))).toBe("task_review_cycles_step_role_check");
    expect(await violated(setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "qa_plan" })))).toBe("task_terminal_sessions_purpose_check");
  });

  it("V-13a migrates an existing review cycle, report, and session without changing their values", async () => {
    const context = await world();
    const { setup, decisionId } = context;
    const [cycle] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { state: "approved" })).returning();
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "review" })).returning();
    await setup.database.update(taskReviewCycles).set({ reviewSessionId: session!.id }).where(eq(taskReviewCycles.id, cycle!.id));
    await setup.database.insert(taskReviewRounds).values({ cycleId: cycle!.id, number: 1, reviewSessionId: session!.id, verdict: "approved", reportPath: "reviews/review-001.md" });
    await applyMigration(setup.client, "0061_qa_cycles_rollback");
    await applyMigration(setup.client, "0061_qa_cycles");
    const rows = await setup.client`select c.kind, c.state, c.review_session_id, r.verdict, r.report_path, s.purpose from task_review_cycles c join task_review_rounds r on r.cycle_id = c.id join task_terminal_sessions s on s.id = c.review_session_id where c.id = ${cycle!.id}`;
    expect(rows).toEqual([{ kind: "review", state: "approved", review_session_id: session!.id, verdict: "approved", report_path: "reviews/review-001.md", purpose: "review" }]);
  });

  it("V-13c removes QA data on rollback and leaves review cycles intact", async () => {
    const context = await world();
    const { setup, decisionId } = context;
    const [review] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { state: "approved" })).returning();
    const [qa] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "qa", state: "approved", stepRole: "qa" })).returning();
    const [round] = await setup.database.insert(taskReviewRounds).values({ cycleId: qa!.id, number: 1 }).returning();
    await setup.database.insert(taskQaImages).values({ roundId: round!.id, taskId: setup.taskId, projectId: setup.project.id, sourcePath: "report.png", contentType: "image/png", byteSize: 4, sha256: "a".repeat(64), content: new Uint8Array([1, 2, 3, 4]) });
    await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "qa" }));
    const plan = crypto.randomUUID();
    const action = crypto.randomUUID();
    const run = crypto.randomUUID();
    await setup.client`insert into task_execution_plans (id, task_id, kind, revision, status, created_by) values (${plan}, ${setup.taskId}, 'os_unified', 1, 'planned', ${setup.ownerId})`;
    await setup.client`insert into task_execution_actions (id, plan_id, task_id, position, kind, inputs, workspace_kind, state) values (${action}, ${plan}, ${setup.taskId}, 1, 'create_spec', '{}', 'isolated', 'planned')`;
    await setup.client`insert into task_execution_runs (id, action_id, task_id, attempt_number, state, snapshot, is_write, idempotency_key, requested_by, qa_result) values (${run}, ${action}, ${setup.taskId}, 1, 'succeeded', '{}', true, ${crypto.randomUUID()}, ${setup.ownerId}, '{"legacy":"preserved"}')`;
    await applyMigration(setup.client, "0061_qa_cycles_rollback");
    const cycles = await setup.client`select id, state from task_review_cycles where task_id = ${setup.taskId}`;
    const images = await setup.client`select to_regclass('task_qa_images') as images`;
    const kindColumn = await setup.client`select column_name from information_schema.columns where table_name = 'task_review_cycles' and column_name = 'kind'`;
    const legacyResult = await setup.client`select qa_result from task_execution_runs where id = ${run}`;
    expect({ cycles, images: images[0]!.images, kindColumn: kindColumn.length, legacyResult: legacyResult[0]!.qa_result }).toEqual({ cycles: [{ id: review!.id, state: "approved" }], images: null, kindColumn: 0, legacyResult: { legacy: "preserved" } });
    await applyMigration(setup.client, "0061_qa_cycles");
  });

  it("V-13d checks image content, exact byte size, and per-round source uniqueness", async () => {
    const context = await world();
    const { setup } = context;
    const [cycle] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "qa" })).returning();
    const [firstRound] = await setup.database.insert(taskReviewRounds).values({ cycleId: cycle!.id, number: 1 }).returning();
    const [secondRound] = await setup.database.insert(taskReviewRounds).values({ cycleId: cycle!.id, number: 2 }).returning();
    const image = (roundId: string, overrides: Record<string, unknown> = {}) => setup.database.insert(taskQaImages).values({ roundId, taskId: setup.taskId, projectId: setup.project.id, sourcePath: "report.png", ...overrides } as never);
    expect(await violated(image(firstRound!.id, { failure: "not_found", content: new Uint8Array([1]) }))).toBe("task_qa_images_failure_content_check");
    expect(await violated(image(firstRound!.id, { contentType: "image/png", byteSize: 3, sha256: "a".repeat(64), content: new Uint8Array([1, 2]) }))).toBe("task_qa_images_content_size_check");
    expect(await violated(image(firstRound!.id, { contentType: "image/png", byteSize: 5242881, sha256: "a".repeat(64), content: new Uint8Array(5242881) }))).toBe("task_qa_images_content_size_check");
    await image(firstRound!.id, { contentType: "image/png", byteSize: 1, sha256: "a".repeat(64), content: new Uint8Array([1]) });
    expect(await violated(image(firstRound!.id, { failure: "limit" }))).toBe("task_qa_images_round_source_unique");
    await image(secondRound!.id, { failure: "not_found" });
    expect(await setup.database.select().from(taskQaImages)).toHaveLength(2);
  });
});
