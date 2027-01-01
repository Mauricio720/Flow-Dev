import { afterEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { mapEntities, tasks } from "../src/infra/database/schema";
import { mapTargetPublicationCase } from "./map-target-publication-support";

let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

describe("publication worker map target guard", () => {
  it("returns an approved publication to review when its only target was removed", async () => {
    let targetId = "";
    const scenario = await mapTargetPublicationCase({ targets: ({ activeId }) => { targetId = activeId; return [{ kind: "entity", itemId: activeId, operation: "change", intent: "Revisar fila", baseRevision: 1, name: "API removida", type: "queue" }]; } });
    close = scenario.close;
    await approve(scenario);
    await scenario.state.database.update(mapEntities).set({ removedAt: new Date() }).where(eq(mapEntities.id, targetId));
    const removed = (await scenario.taskDao.mapSnapshot(scenario.project.id))?.entities.find((entity) => entity.id === targetId);
    expect(removed).toMatchObject({ id: targetId, removedAt: expect.any(String) });
    expect((await scenario.taskDao.findRevision(scenario.taskId, scenario.revisionId))?.canonicalDraft).toMatchObject({ mapTargets: [{ itemId: targetId }] });
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    await scenario.worker.tick();
    expect(log).toHaveBeenCalledWith("[map-publication] rejected", { taskId: scenario.taskId, reason: "map_target_removed" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("API removida");
    log.mockRestore();
    expect(scenario.calls.create).toBe(0);
    expect(await scenario.taskDao.findScoped(scenario.project.id, scenario.taskId)).toMatchObject({ status: "draft_ready", lastError: "map_target_removed" });
  });

  it("rechecks a publication approved before the target requirement became active", async () => {
    const scenario = await mapTargetPublicationCase({ requiresMapTarget: false });
    close = scenario.close;
    await approve(scenario);
    await scenario.state.database.update(tasks).set({ requiresMapTarget: true }).where(eq(tasks.id, scenario.taskId));
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    await scenario.worker.tick();
    expect(log).toHaveBeenCalledWith("[map-publication] rejected", { taskId: scenario.taskId, reason: "map_target_required" });
    log.mockRestore();
    expect(scenario.calls.create).toBe(0);
    expect(await scenario.taskDao.findScoped(scenario.project.id, scenario.taskId)).toMatchObject({ status: "draft_ready", lastError: "map_target_required" });
  });
});

async function approve(scenario: Awaited<ReturnType<typeof mapTargetPublicationCase>>) {
  const preview = await scenario.caller().preview({ projectId: scenario.project.id, taskId: scenario.taskId, revisionId: scenario.revisionId });
  await scenario.caller().publish({ projectId: scenario.project.id, taskId: scenario.taskId, requestKey: crypto.randomUUID(), expectedVersion: 7, revisionId: scenario.revisionId, repositoryId: "202", previewHash: preview.previewHash });
}
