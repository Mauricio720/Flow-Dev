import { afterEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { taskReviewCycles } from "../src/infra/database/schema";
import { applyMigration } from "./database";
import { closeTaskFixture } from "./task-api-support";
import { publishedTask } from "./planning-support";

afterEach(closeTaskFixture);

describe("0079 base integrations migration", () => {
  it("preserves existing cycles and accepts integrate with an empty registry", async () => {
    const setup = await publishedTask();
    await applyMigration(setup.client, "0079_base_integrations_rollback");
    const [cycle] = await setup.database.insert(taskReviewCycles).values(cycleValues(setup)).returning();
    await applyMigration(setup.client, "0079_base_integrations");
    const before = await setup.client`select id, state, step_role from task_review_cycles where id = ${cycle!.id}`;
    await setup.client`update task_review_cycles set state = 'executing', step_role = 'integrate' where id = ${cycle!.id}`;
    const after = await setup.client`select count(*)::int as count from task_base_integrations`;
    expect(before).toEqual([{ id: cycle!.id, state: "approved", step_role: "review" }]);
    expect(after).toEqual([{ count: 0 }]);
  });

  it("stops an integrate cycle and restores the old role constraint on rollback", async () => {
    const setup = await publishedTask();
    const [cycle] = await setup.database.insert(taskReviewCycles).values(cycleValues(setup, { state: "executing", stepRole: "integrate" })).returning();
    await applyMigration(setup.client, "0079_base_integrations_rollback");
    const [stopped] = await setup.client`select state, step_role, ended_at, stop_reason from task_review_cycles where id = ${cycle!.id}`;
    const violation = await setup.client`update task_review_cycles set step_role = 'integrate' where id = ${cycle!.id}`.catch((error: { cause?: { constraint_name?: string }; constraint_name?: string }) => error.cause?.constraint_name ?? error.constraint_name);
    expect(stopped).toMatchObject({ state: "stopped", step_role: "regression", stop_reason: expect.stringContaining("reversão") });
    expect(stopped!.ended_at).toBeTruthy();
    expect(violation).toBe("task_review_cycles_step_role_check");
    expect(await setup.client`select to_regclass('task_base_integrations') as table`).toEqual([{ table: null }]);
  });

  it("registers migration 0079 after 0078", async () => {
    const journal = await readFile(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8");
    const entries = (JSON.parse(journal) as { entries: { tag: string; when: number }[] }).entries;
    const current = entries.find((entry) => entry.tag === "0079_base_integrations");
    expect(current?.when).toBeGreaterThan(entries.find((entry) => entry.tag === "0078_task_automations")!.when);
  });
});

function cycleValues(setup: Awaited<ReturnType<typeof publishedTask>>, overrides: Record<string, unknown> = {}) {
  return { taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/base", partial: false, state: "approved", ...overrides } as never;
}
