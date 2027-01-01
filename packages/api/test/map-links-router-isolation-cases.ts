import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { MapLinkService } from "../src/application/services/map-links/mapLinkService";
import { MapLinksController } from "../src/controllers/mapLinksController";
import { DrizzleMapLinkDao } from "../src/infra/database/dao/map-links/mapLinkWriter";
import { DrizzleTaskDao } from "../src/infra/database/dao/tasks/drizzleTaskDao";
import { taskMapLinks, users } from "../src/infra/database/schema";
import { createMapLinksRouter } from "../src/routers/mapLinks";
import { foreignLinkedIssue } from "./map-foreign-project-support";
import { mapLinksFixture, saveLink } from "./map-links-support";

const MISSING = "00000000-0000-4000-8000-000000000099";
let world: Awaited<ReturnType<typeof mapLinksFixture>> | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

function realCaller(userId: string) {
  const service = new MapLinkService(new DrizzleMapLinkDao(world!.database), new DrizzleTaskDao(world!.database));
  return createMapLinksRouter(new MapLinksController(service, world!.repositoryAccess)).createCaller({ principal: { userId, sessionId: world!.sessionId }, requestId: "map-links-isolation" });
}

async function procedures(api: ReturnType<typeof realCaller>, ids: { taskId: string; itemId: string; linkId: string; kind?: "entity" | "connection" }) {
  const scope = { projectId: world!.project.id, taskId: ids.taskId };
  const item = { kind: ids.kind ?? "entity", itemId: ids.itemId };
  const change = { operation: "remove" as const, intent: "Invadir", linkId: ids.linkId, version: 1 };
  return [() => api.byTask(scope), () => api.byItem({ projectId: scope.projectId, ...item }), () => api.add({ ...scope, ...item, operation: "change", intent: "Invadir" }), () => api.update({ ...scope, ...change }), () => api.remove({ ...scope, linkId: ids.linkId, version: 1 })];
}

const refusal = (work: () => Promise<unknown>) => work().then(() => "accepted", (error: { code: string; message: string; cause?: { reason: string } }) => ({ code: error.code, message: error.message, reason: error.cause?.reason }));
const notFound = (reason: string) => ({ code: "NOT_FOUND", message: "Tarefa indisponível", reason });

describe("map links isolation", () => {
  it("V-08d refuses a person without access to the project in all five procedures", async () => {
    world = await mapLinksFixture();
    const link = await saveLink(world);
    const [outsider] = await world.database.insert(users).values({ name: "Fora", email: "outsider@test.invalid" }).returning();
    for (const call of await procedures(realCaller(outsider!.id), { taskId: world.taskId, itemId: world.entities[1]!.id, linkId: link.id })) expect(await refusal(call)).toEqual(notFound("project_unavailable"));
    expect(await world.database.select().from(taskMapLinks)).toMatchObject([{ id: link.id, version: 1, operation: "change" }]);
    await expect(realCaller(world.ownerId).byTask({ projectId: world.project.id, taskId: world.taskId })).resolves.toMatchObject({ items: [{ id: link.id }] });
  });

  it("V-08f answers real task, link, and items of another project exactly like missing IDs", async () => {
    world = await mapLinksFixture();
    const other = await foreignLinkedIssue(world);
    const api = realCaller(world.ownerId);
    const own = { taskId: world.taskId, itemId: world.entities[0]!.id };
    const attempts = [
      { foreign: { ...own, taskId: other.task.id, linkId: other.link.id }, missing: { ...own, taskId: MISSING, linkId: MISSING }, calls: [0, 2, 3, 4] },
      { foreign: { ...own, itemId: other.entity.id, linkId: other.link.id }, missing: { ...own, itemId: MISSING, linkId: MISSING }, calls: [1, 2, 3, 4] },
      { foreign: { ...own, itemId: other.connection.id, kind: "connection" as const, linkId: MISSING }, missing: { ...own, itemId: MISSING, kind: "connection" as const, linkId: MISSING }, calls: [1, 2] },
    ];
    for (const attempt of attempts) {
      const foreign = await procedures(api, attempt.foreign);
      const missing = await procedures(api, attempt.missing);
      for (const index of attempt.calls) {
        expect(await refusal(foreign[index]!)).toEqual(notFound("task_unavailable"));
        expect(await refusal(missing[index]!)).toEqual(notFound("task_unavailable"));
      }
    }
    expect(await world.database.select().from(taskMapLinks)).toMatchObject([{ id: other.link.id, version: 1, intent: "Segredo alheio" }]);
    expect(await world.database.select().from(taskMapLinks).where(eq(taskMapLinks.taskId, world.taskId))).toHaveLength(0);
  });
});
