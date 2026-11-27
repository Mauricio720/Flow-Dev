import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../src/infra/database/schema";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { assignedFixture, closeAssigned, resetAssigned, type AssignedFixture } from "./assigned-support";
import { seedActivityEvent, seedActivityWork, seedProgressTaskSet } from "./assigned-activity-support";

let f: AssignedFixture;
beforeAll(async () => { f = await assignedFixture(); });
beforeEach(() => resetAssigned(f));
afterAll(closeAssigned);

describe("assigned work query count", () => {
  it("uses the same fixed number of queries for one and twenty complete work items", async () => {
    const taskIds = [];
    for (let index = 0; index < 20; index += 1) taskIds.push(await seedActivityWork(f, new Date(`2026-11-25T13:${String(index).padStart(2, "0")}:00Z`)));
    for (const taskId of taskIds) {
      await seedActivityEvent(f, taskId, { occurredAt: new Date("2026-11-27T17:00:00Z") });
      await seedProgressTaskSet(f, taskId, ["pending"]);
    }
    const queries: string[] = [];
    const database = drizzle(f.client, { schema, logger: { logQuery: (query) => queries.push(query) } });
    const dao = new DrizzleIssueClaimDao(database);
    const query = { projectId: f.project.id, operatorUserId: f.u1.id, after: null, limit: 1 };
    await dao.active(query);
    const oneItemCount = queries.splice(0).length;
    await dao.active({ ...query, limit: 20 });
    expect([oneItemCount, queries.length]).toEqual([8, 8]);
  }, 60_000);
});
