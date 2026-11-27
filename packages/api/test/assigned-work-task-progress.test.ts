import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { assignedFixture, closeAssigned, resetAssigned, type AssignedFixture } from "./assigned-support";
import { seedActivityWork, seedProgressFile, seedProgressSpec, seedProgressTaskSet } from "./assigned-activity-support";

let f: AssignedFixture;
beforeAll(async () => { f = await assignedFixture(); });
beforeEach(() => resetAssigned(f));
afterAll(closeAssigned);

async function activeItems() {
  return (await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20 })).items;
}

describe("assigned work task set progress", () => {
  it("counts completed tasks from the latest captured set", async () => {
    const taskId = await seedActivityWork(f);
    await seedProgressTaskSet(f, taskId, ["completed", "completed", "completed", "pending", "pending", "pending", "pending"]);
    const item = (await activeItems()).find((row) => row.taskId === taskId)!;
    expect(item.progress).toMatchObject({ stage: "tasks", stageState: "current", tasks: { completed: 3, total: 7 } });
  });

  it("isolates an unreadable task set from a readable completed set", async () => {
    const invalidId = await seedActivityWork(f);
    const completeId = await seedActivityWork(f, new Date("2026-11-25T13:58:00Z"));
    await seedProgressFile(f, { taskId: invalidId, path: "_tasks.md", content: "invalid yaml", skill: "spec-to-tasks" });
    await seedProgressTaskSet(f, completeId, Array(7).fill("completed"));
    const items = await activeItems();
    expect(items.find((row) => row.taskId === invalidId)?.progress).toMatchObject({ stage: "tasks", stageState: "current", tasks: null });
    expect(items.find((row) => row.taskId === completeId)?.progress).toMatchObject({ stage: "tasks", stageState: "done", tasks: { completed: 7, total: 7 } });
  });

  it("logs an unreadable manifest only on its first read", async () => {
    const taskId = await seedActivityWork(f);
    await seedProgressFile(f, { taskId, path: "_tasks.md", content: "invalid yaml", skill: "spec-to-tasks" });
    const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      await activeItems();
      await activeItems();
      expect(warning.mock.calls.filter(([message]) => String(message).includes("manifest_invalid"))).toHaveLength(1);
    } finally {
      warning.mockRestore();
    }
  });

  it("shows spec only when a captured spec has a spec-writer version", async () => {
    const captured = await seedActivityWork(f);
    const otherSkill = await seedActivityWork(f, new Date("2026-11-25T13:58:00Z"));
    await seedProgressSpec(f, { taskId: captured, path: "docs/specs/activity/spec.md", skill: "spec-writer" });
    await seedProgressSpec(f, { taskId: otherSkill, path: "spec.md", skill: "another-skill" });
    const items = await activeItems();
    expect(items.find((row) => row.taskId === captured)?.progress).toMatchObject({ stage: "spec", stageState: "done" });
    expect(items.find((row) => row.taskId === otherSkill)?.progress).toMatchObject({ stage: "planning", stageState: "pending" });
  });
});
