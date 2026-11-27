import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { encodeBoundCursor } from "../src/application/services/assigned-issues/assignedIssueCursor";
import { assignedFixture, closeAssigned, rejection, resetAssigned, type AssignedFixture } from "./assigned-support";
import { seedActivityEvent, seedActivityWork } from "./assigned-activity-support";

let f: AssignedFixture;
beforeAll(async () => { f = await assignedFixture(); });
beforeEach(() => resetAssigned(f));
afterAll(closeAssigned);

describe("assigned work activity paging", () => {
  it("returns 25 unchanged claims across pages of 20 and 5", async () => {
    for (let index = 0; index < 25; index += 1) await seedActivityWork(f, new Date(`2026-11-25T13:${String(index).padStart(2, "0")}:00Z`));
    const first = await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20 });
    const second = await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20, cursor: first.nextCursor! });
    const all = await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 50 });
    expect(first.items).toHaveLength(20);
    expect(second.items).toHaveLength(5);
    expect(second.nextCursor).toBeNull();
    expect([...first.items, ...second.items].map((item) => item.taskId)).toEqual(all.items.map((item) => item.taskId));
  }, 60_000);

  it("preserves microseconds in keyset cursors across one item pages", async () => {
    const timestamps = ["123456", "123789", "123999", "122000", "125000"];
    const byTimestamp = new Map<string, string>();
    for (const micros of timestamps) {
      const taskId = await seedActivityWork(f, new Date("2026-11-25T13:57:00Z"));
      const records = await seedActivityEvent(f, taskId, { occurredAt: new Date("2026-11-27T17:10:00.123Z") });
      await f.database.execute(sql`update task_terminal_events set occurred_at = ${`2026-11-27 17:10:00.${micros}+00`}::timestamptz where session_id = ${records.session.id} and kind = 'command'`);
      byTimestamp.set(micros, taskId);
    }
    const pages = [];
    let cursor: string | undefined;
    do {
      const page = await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 1, cursor });
      pages.push(...page.items.map((item) => item.taskId));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    expect(pages).toHaveLength(5);
    expect(new Set(pages).size).toBe(5);
    expect(pages).toEqual([byTimestamp.get("125000"), byTimestamp.get("123999"), byTimestamp.get("123789"), byTimestamp.get("123456"), byTimestamp.get("122000")]);
  }, 60_000);

  it("rejects cursor positions that do not contain a valid activity timestamp", async () => {
    const binding = { projectId: f.project.id, actorId: f.u1.id, boardId: "mine" };
    const oldPosition = encodeBoundCursor(binding, { claimedAt: "2026-11-25T13:57:00.000Z", id: crypto.randomUUID() });
    const invalidActivity = encodeBoundCursor(binding, { activityAt: "nope", id: crypto.randomUUID() });
    const shortDate = encodeBoundCursor(binding, { activityAt: "2026", id: crypto.randomUUID() });
    const invalidId = encodeBoundCursor(binding, { activityAt: "2026-11-27 17:10:00.123456+00", id: "x" });
    const read = (cursor: string) => f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20, cursor });
    expect(await rejection(read(oldPosition))).toMatchObject({ code: "BAD_REQUEST", reason: "invalid_cursor" });
    expect(await rejection(read(invalidActivity))).toMatchObject({ code: "BAD_REQUEST", reason: "invalid_cursor" });
    expect(await rejection(read(shortDate))).toMatchObject({ code: "BAD_REQUEST", reason: "invalid_cursor" });
    expect(await rejection(read(invalidId))).toMatchObject({ code: "BAD_REQUEST", reason: "invalid_cursor" });
  });
});
