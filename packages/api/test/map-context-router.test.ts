import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskMapContextDeliveries, taskMapContexts, taskOperations, taskPlanningDecisions, taskPublicationAttempts, taskTerminalSessions } from "../src/infra/database/schema";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { MapContextController } from "../src/controllers/mapContextController";
import { DrizzleMapContextHistoryDao } from "../src/infra/database/dao/map-context/mapContextHistory";
import { createMapContextRouter } from "../src/routers/mapContext";
import { mapContextFixture } from "./map-context-support";

let world: Awaited<ReturnType<typeof mapContextFixture>> | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

describe("map context history router", () => {
  it("V-04h returns versions, planning and spec deliveries, dates, absences, and stored content", async () => {
    world = await mapContextFixture();
    const [context] = await world.database.insert(taskMapContexts).values({ taskId: world.taskId, number: 1, contentHash: "b".repeat(64), content: "# Contexto do mapa\n\n## 1. API" }).returning();
    const [attempt] = await world.database.select().from(taskPublicationAttempts).where(eq(taskPublicationAttempts.taskId, world.taskId));
    const planOperationId = "00000000-0000-4000-8000-000000000072";
    await world.database.insert(taskOperations).values({ id: planOperationId, taskId: world.taskId, kind: "plan", state: "succeeded", initiatedSessionId: world.sessionId, baseTaskVersion: 9, publicationAttemptId: attempt!.id, inputHash: "c".repeat(64) });
    const [decision] = await world.database.insert(taskPlanningDecisions).values({ taskId: world.taskId, operationId: planOperationId, publicationAttemptId: attempt!.id, executionId: crypto.randomUUID(), recommendedRoute: "tech_spec", selectedRoute: "tech_spec", decisionSource: "AI", complexity: "medium", summary: "Escopo claro", reasons: ["Issue vinculada"], uncertainties: [] }).returning();
    const [session] = await world.database.insert(taskTerminalSessions).values({ taskId: world.taskId, projectId: world.project.id, userId: world.ownerId, planningDecisionId: decision!.id, route: "tech_spec", purpose: "route", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/repo", dirty: false }).returning();
    await world.database.insert(taskMapContextDeliveries).values([{ contextId: context!.id, operationId: planOperationId }, { contextId: context!.id, sessionId: session!.id, missingGuides: ["docs/spec.md"] }]);
    const api = caller();
    const history = await api.byTask({ projectId: world.project.id, taskId: world.taskId });
    expect(history.versions).toMatchObject([{ contextId: context!.id, number: 1, targets: 1 }]);
    const deliveries = history.versions[0]!.deliveries;
    expect(deliveries.map((delivery) => delivery.purpose).sort()).toEqual(["planning", "spec"]);
    expect(deliveries.find((delivery) => delivery.purpose === "spec")).toMatchObject({ sessionId: session!.id, missingGuides: ["docs/spec.md"] });
    expect(deliveries.find((delivery) => delivery.purpose === "planning")).toMatchObject({ operationId: planOperationId, missingGuides: [] });
    expect(deliveries.every((delivery) => delivery.deliveredAt instanceof Date)).toBe(true);
    expect(history.versions[0]!.bytes).toBeGreaterThan(0);
    expect((await api.content({ projectId: world.project.id, taskId: world.taskId, number: 1 })).content).toContain("## 1. API");
  });

  it("V-12e allows reads on an archived repository and denies users without project access", async () => {
    world = await mapContextFixture();
    expect((await caller(true).byTask({ projectId: world.project.id, taskId: world.taskId })).versions).toEqual([]);
    await expect(caller(true, "00000000-0000-4000-8000-000000000099").byTask({ projectId: world.project.id, taskId: world.taskId })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(caller(true, "00000000-0000-4000-8000-000000000099").content({ projectId: world.project.id, taskId: world.taskId, number: 1 })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("V-12f returns NOT_FOUND for another project or a missing version", async () => {
    world = await mapContextFixture();
    const other = await world.createProject({ githubId: "203", nodeId: "R_203", owner: "acme", name: "second", visibility: "private", archived: false }, "Other");
    await expect(caller().byTask({ projectId: other.id, taskId: world.taskId })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(caller().content({ projectId: world.project.id, taskId: world.taskId, number: 99 })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

function caller(archived = false, userId?: string) {
  const current = world!;
  const repositories = { requireRead: async (actor: { userId: string }, projectId: string) => {
    if (projectId !== current.project.id || ![current.ownerId, current.readerId].includes(actor.userId)) throw new TaskError("project_unavailable");
    return { archived };
  } } as never;
  const controller = new MapContextController(new DrizzleMapContextHistoryDao(current.database), repositories);
  return createMapContextRouter(controller).createCaller({ principal: { userId: userId ?? current.readerId, sessionId: current.sessionId }, requestId: "map-context-test" });
}
