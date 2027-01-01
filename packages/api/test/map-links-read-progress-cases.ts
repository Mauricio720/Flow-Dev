import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { MapLinkService } from "../src/application/services/map-links/mapLinkService";
import { DrizzleMapLinkDao } from "../src/infra/database/dao/map-links/mapLinkWriter";
import { DrizzleTaskDao } from "../src/infra/database/dao/tasks/drizzleTaskDao";
import { mapEntities, projectMaps, taskMapLinks, taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { seedActivityEvent, seedActivityWork, seedProgressSpec, seedProgressTaskSet } from "./assigned-activity-support";
import { assignedFixture, closeAssigned, resetAssigned, type AssignedFixture } from "./assigned-support";

let f: AssignedFixture;
const seededAt = new Date("2026-11-27T17:00:00Z");

async function withSession(taskId: string, reviewState: "reviewing" | "approved", status: "running" | "waiting") {
  const records = await seedActivityEvent(f, taskId, { occurredAt: seededAt });
  await f.database.update(taskReviewCycles).set({ state: reviewState, endedAt: reviewState === "approved" ? seededAt : null }).where(eq(taskReviewCycles.id, records.review.id));
  await f.database.update(taskTerminalSessions).set({ status }).where(eq(taskTerminalSessions.id, records.session.id));
}

async function linkTasks(taskIds: string[]) {
  const [map] = await f.database.insert(projectMaps).values({ projectId: f.project.id }).returning();
  const [entity] = await f.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" }).returning();
  await f.database.insert(taskMapLinks).values(taskIds.map((taskId) => ({ taskId, mapId: map!.id, entityId: entity!.id, operation: "change", intent: "Vinculada", baseRevision: 0, createdByUserId: f.u1.id, updatedByUserId: f.u1.id })));
  return entity!.id;
}

describe("map link progress by item", () => {
  beforeAll(async () => { f = await assignedFixture(); });
  beforeEach(() => resetAssigned(f));
  afterAll(closeAssigned);

  it("V-09d shows the same stage and state as the in-progress list in every stage", async () => {
    const [planning, spec, taskSet, execution, review] = [await seedActivityWork(f), await seedActivityWork(f), await seedActivityWork(f), await seedActivityWork(f), await seedActivityWork(f)];
    await seedProgressSpec(f, { taskId: spec!, path: "docs/specs/activity/spec.md", skill: "spec-writer" });
    await seedProgressTaskSet(f, taskSet!, ["completed", "pending"]);
    await withSession(execution!, "approved", "waiting");
    await withSession(review!, "reviewing", "running");
    const itemId = await linkTasks([planning!, spec!, taskSet!, execution!, review!]);
    const listed = (await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20 })).items;
    const service = new MapLinkService(new DrizzleMapLinkDao(f.database), new DrizzleTaskDao(f.database));
    const linked = (await service.byItem({ projectId: f.project.id, kind: "entity", itemId, limit: 20 })).items;
    const byTask = new Map(linked.map((item) => [item.taskId, item]));
    for (const item of listed) expect(byTask.get(item.taskId)?.progress).toEqual(item.progress);
    const stages = [planning, spec, taskSet, execution, review].map((taskId) => { const { stage, stageState } = byTask.get(taskId!)!.progress; return `${stage}/${stageState}`; });
    expect(stages).toEqual(["planning/pending", "spec/done", "tasks/current", "execution/yours", "review/current"]);
    expect(listed).toHaveLength(5);
  });
});
