import { readFile } from "node:fs/promises";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { applyMigration } from "./database";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);
const MIGRATION = "0073_regression_cycles";
const ROLLBACK = `${MIGRATION}_rollback`;

function cycleValues(context: Awaited<ReturnType<typeof world>>, overrides: Record<string, unknown> = {}) {
  return { taskId: context.setup.taskId, projectId: context.setup.project.id, hostId: "host-test", startedBy: context.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/test", partial: false, ...overrides } as never;
}

async function violated(operation: Promise<unknown>) {
  try { await operation; return null; } catch (error) { return (error as { cause?: { constraint_name?: string } }).cause?.constraint_name ?? "other"; }
}

describe("0073 regression cycles migration", () => {
  it("preserves Review and QA data and initializes code_tree to null", async () => {
    const context = await world();
    const [review] = await context.setup.database.insert(taskReviewCycles).values(cycleValues(context, { state: "approved" })).returning();
    const [qa] = await context.setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "qa", state: "approved", stepRole: "qa" })).returning();
    await applyMigration(context.setup.client, ROLLBACK);
    await applyMigration(context.setup.client, MIGRATION);
    const rows = (await context.setup.database.select({ id: taskReviewCycles.id, kind: taskReviewCycles.kind, state: taskReviewCycles.state, role: taskReviewCycles.stepRole, codeTree: taskReviewCycles.codeTree }).from(taskReviewCycles).where(eq(taskReviewCycles.taskId, context.setup.taskId))).sort((left, right) => left.kind.localeCompare(right.kind));
    expect(rows).toEqual([{ id: qa!.id, kind: "qa", state: "approved", role: "qa", codeTree: null }, { id: review!.id, kind: "review", state: "approved", role: "review", codeTree: null }]);
  });

  it("accepts regression kinds and purposes, rejects invalid values and prevents a second active cycle", async () => {
    const context = await world();
    const { setup, decisionId } = context;
    const [cycle] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "regression", stepRole: "regression" })).returning();
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "regression" })).returning();
    expect({ kind: cycle!.kind, role: cycle!.stepRole, purpose: session!.purpose }).toEqual({ kind: "regression", role: "regression", purpose: "regression" });
    expect(await violated(setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "unknown" })))).toBe("task_review_cycles_kind_check");
    expect(await violated(setup.database.insert(taskReviewCycles).values(cycleValues(context, { stepRole: "unknown" })))).toBe("task_review_cycles_step_role_check");
    expect(await violated(setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "unknown" })))).toBe("task_terminal_sessions_purpose_check");
    expect(await violated(setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "qa" })))).toBe("task_review_cycles_task_active_unique");
  });

  it("rolls back only regression rows, restores the old checks and can be reapplied", async () => {
    const context = await world();
    const { setup, decisionId } = context;
    const [review] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { state: "approved" })).returning();
    const [qa] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "qa", state: "approved", stepRole: "qa" })).returning();
    const [regression] = await setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "regression", stepRole: "regression" })).returning();
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "regression" })).returning();
    await setup.database.insert(taskReviewRounds).values({ cycleId: regression!.id, number: 1 });
    await applyMigration(setup.client, ROLLBACK);
    const rows = await setup.client`select kind, state from task_review_cycles where task_id = ${setup.taskId} order by kind`;
    const removed = await setup.client`select to_regclass('task_review_cycles') as cycles, exists(select 1 from information_schema.columns where table_name = 'task_review_cycles' and column_name = 'code_tree') as code_tree`;
    expect(rows).toEqual([{ kind: "qa", state: "approved" }, { kind: "review", state: "approved" }]);
    expect(removed).toEqual([{ cycles: "task_review_cycles", code_tree: false }]);
    expect(await setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, regression!.id))).toEqual([]);
    expect(await setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, session!.id))).toEqual([]);
    const preserved = await setup.client`select id from task_review_cycles where id in ${setup.client([review!.id, qa!.id])}`;
    expect(preserved).toHaveLength(2);
    await expect(setup.client`update task_review_cycles set kind = 'regression' where id = ${review!.id}`).rejects.toThrow();
    await applyMigration(setup.client, MIGRATION);
    await setup.database.update(taskReviewCycles).set({ kind: "regression", stepRole: "regression" }).where(eq(taskReviewCycles.id, review!.id));
    const [updated] = await setup.database.select({ kind: taskReviewCycles.kind, role: taskReviewCycles.stepRole }).from(taskReviewCycles).where(eq(taskReviewCycles.id, review!.id));
    expect(updated).toEqual({ kind: "regression", role: "regression" });
  });

  it("registers a migration journal timestamp newer than every previous entry", async () => {
    const journal = JSON.parse(await readFile(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8")) as { entries: { when: number; tag: string }[] };
    const position = journal.entries.findIndex((entry) => entry.tag === MIGRATION);
    const current = journal.entries[position]!;
    expect(current).toMatchObject({ tag: MIGRATION, when: 1795800000014 });
    expect(current.when).toBeGreaterThan(Math.max(...journal.entries.slice(0, position).map((entry) => entry.when)));
  });
});
