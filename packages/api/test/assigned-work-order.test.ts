import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { desc, eq } from "drizzle-orm";
import { taskIssueClaims } from "../src/infra/database/schema";
import { assignedFixture, closeAssigned, resetAssigned, type AssignedFixture } from "./assigned-support";
import { seedActivityEvent, seedActivityWork } from "./assigned-activity-support";

let f: AssignedFixture;
beforeAll(async () => { f = await assignedFixture(); });
beforeEach(() => resetAssigned(f));
afterAll(closeAssigned);

const active = (userId: string, filter: "mine" | "shared" = "mine") => f.caller(userId).active({ projectId: f.project.id, filter, limit: 20 });

describe("assigned work activity order", () => {
  it("puts the most recently active claim first", async () => {
    const earlier = await seedActivityWork(f, new Date("2026-11-25T13:57:00Z"));
    const later = await seedActivityWork(f, new Date("2026-11-26T10:24:00Z"));
    await seedActivityEvent(f, earlier, { occurredAt: new Date("2026-11-27T17:10:00Z") });
    expect((await active(f.u1.id)).items.map((item) => item.taskId)).toEqual([earlier, later]);
  });

  it("uses claim time when there is no later activity and breaks ties by claim id", async () => {
    const taskIds = await Promise.all([0, 1, 2].map(() => seedActivityWork(f, new Date("2026-11-25T13:57:00Z"))));
    const claims = await f.database.select({ id: taskIssueClaims.id, taskId: taskIssueClaims.taskId }).from(taskIssueClaims).where(eq(taskIssueClaims.projectId, f.project.id)).orderBy(desc(taskIssueClaims.id));
    const expected = claims.map((row) => row.taskId);
    const first = await active(f.u1.id);
    const second = await active(f.u1.id);
    expect(first.items.map((item) => item.taskId)).toEqual(expected);
    expect(second.items.map((item) => item.taskId)).toEqual(expected);
    expect(new Set(taskIds).size).toBe(3);
  });

  it("keeps project and mine filters scoped to their operators", async () => {
    const own = await seedActivityWork(f, new Date("2026-11-25T13:57:00Z"), f.u1.id);
    const other = await seedActivityWork(f, new Date("2026-11-25T13:57:00Z"), f.u2.id);
    await seedActivityEvent(f, other, { occurredAt: new Date("2026-11-27T17:10:00Z") });
    expect((await active(f.u1.id, "shared")).items.map((item) => item.taskId)).toEqual([other, own]);
    expect((await active(f.u1.id)).items.map((item) => item.taskId)).toEqual([own]);
    expect((await active(f.u2.id)).items.map((item) => item.taskId)).toEqual([other]);
  });
});
