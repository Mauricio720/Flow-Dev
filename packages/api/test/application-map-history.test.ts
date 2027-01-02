import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mapEntities, mapRevisions, projectMaps, taskIssueSources, tasks, users } from "../src/infra/database/schema";
import { DrizzleMapReadDao } from "../src/infra/database/dao/application-map/drizzleMapReadDao";
import { applicationMapWorld, otherRepository } from "./application-map-support";

describe("application map item history", () => {
  it("V-08i pages ten revisions newest first and keeps removed items readable", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "history", message: "Histórico", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const [entity] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API", removedAt: new Date() }).returning();
    await world.state.database.insert(mapRevisions).values(Array.from({ length: 12 }, (_, index) => ({ mapId: map!.id, number: index + 1, itemKind: "entity", itemId: entity!.id, action: index === 11 ? "removed" : "updated", before: { name: `API ${index}` }, after: { name: `API ${index + 1}` }, authorUserId: world.state.member.id })));
    const dao = new DrizzleMapReadDao(world.state.database);
    const first = await dao.history(world.project.id, entity!.id);
    const second = await dao.history(world.project.id, entity!.id, first.nextCursor ?? undefined);
    expect(first.items.map((item) => item.number)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    expect(second.items.map((item) => item.number)).toEqual([2, 1]);
    const [author] = await world.state.database.select({ name: users.name }).from(users).where(eq(users.id, world.state.member.id));
    expect(first.items[0]).toMatchObject({ action: "removed", authorName: author!.name, before: { name: "API 11" }, after: { name: "API 12" } });
    const other = await world.state.project(otherRepository(), "Other");
    expect(await dao.history(other.id, entity!.id)).toMatchObject({ found: false, items: [] });
  });

  it("V-09s names the issue of a revision and nothing without one or after it is deleted", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "issue", message: "Histórico", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const [entity] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" }).returning();
    const [task] = await world.state.database.insert(tasks).values({ projectId: world.project.id, authorUserId: world.state.member.id, repositoryId: "202", repositoryNodeId: "R_202", status: "published", version: 1 }).returning();
    await world.state.database.insert(taskIssueSources).values({ taskId: task!.id, projectId: world.project.id, repositoryId: "202", repositoryNodeId: "R_202", issueNodeId: "I_12", issueNumber: 12, issueUrl: "https://github.com/a/b/issues/12", origin: "external" });
    const base = { mapId: map!.id, itemKind: "entity", itemId: entity!.id, action: "updated", before: { name: "a" }, after: { name: "b" }, authorUserId: world.state.member.id };
    await world.state.database.insert(mapRevisions).values([{ ...base, number: 1 }, { ...base, number: 2, taskId: task!.id }]);
    const dao = new DrizzleMapReadDao(world.state.database);
    const issues = async () => (await dao.history(world.project.id, entity!.id)).items.map((item) => item.issue);
    expect(await issues()).toEqual([{ taskId: task!.id, issueNumber: 12 }, null]);
    await world.state.database.delete(taskIssueSources);
    await world.state.database.delete(tasks).where(eq(tasks.id, task!.id));
    expect(await issues()).toEqual([null, null]);
  });
});
