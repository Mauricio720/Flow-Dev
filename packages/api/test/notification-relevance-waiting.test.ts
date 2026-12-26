import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { taskAcceptanceCriteria, taskArtifacts, taskPlanningDecisions, taskReviewCycles, taskRouteSwitches, taskSessionPlanRuns, taskSessionPlans, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { publishedTask, seedReview } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

describe("notification relevance for waiting and completed events", () => {
  it("cancels a planning prompt after its decision is approved", async () => {
    const setup = await publishedTask(); try {
      await seedReview(setup);
      const [decision] = await setup.database.select().from(taskPlanningDecisions);
      const dao = new DrizzleNotificationRelevanceDao(setup.database); const delivery = { kind: "EV-01", taskId: setup.taskId, refs: { decisionId: decision.id } } as never;
      expect(await dao.isStillRelevant(delivery)).toBe(true);
      await setup.database.update(taskPlanningDecisions).set({ status: "approved", approvedByUserId: setup.ownerId, approvedAt: new Date() }).where(eq(taskPlanningDecisions.id, decision.id));
      expect(await dao.isStillRelevant(delivery)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
  it("cancels a captured plan completion after a review starts", async () => {
    const setup = await publishedTask(); try {
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const planId = crypto.randomUUID(); const runId = crypto.randomUUID();
      await setup.database.insert(taskSessionPlans).values({ id: planId, taskId: setup.taskId, tasksFolder: "docs/tasks", manifestVersion: 1, updatedBy: setup.ownerId });
      await setup.database.insert(taskSessionPlanRuns).values({ id: runId, planId, hostId: "host", startedBy: setup.ownerId, state: "completed", requestKey: crypto.randomUUID() });
      const delivery = { kind: "EV-08", taskId: setup.taskId, createdAt: new Date("2026-11-30T12:00:00Z"), refs: { planRunId: runId } } as never;
      expect(await dao.isStillRelevant(delivery)).toBe(true);
      await setup.database.insert(taskReviewCycles).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "codex", executorEffort: "high", tasksFolder: "docs/specs/test", partial: false, state: "reviewing", startedAt: new Date("2026-11-30T12:01:00Z") });
      expect(await dao.isStillRelevant(delivery)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
  it("keeps a session question only while the referenced session is asking", async () => {
    const setup = await publishedTask(); try {
      await seedReview(setup);
      const [decision] = await setup.database.select().from(taskPlanningDecisions);
      const sessionId = crypto.randomUUID(); const dao = new DrizzleNotificationRelevanceDao(setup.database);
      await setup.database.insert(taskTerminalSessions).values({ id: sessionId, taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decision.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/task", dirty: false, status: "asking" });
      const delivery = { kind: "EV-02", taskId: setup.taskId, refs: { sessionId } } as never;
      expect(await dao.isStillRelevant(delivery)).toBe(true);
      await setup.database.update(taskTerminalSessions).set({ status: "ended" }).where(eq(taskTerminalSessions.id, sessionId));
      expect(await dao.isStillRelevant(delivery)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
  it("keeps a caveat notice only for the same review round in caveats", async () => {
    const setup = await publishedTask(); try {
      const [cycle] = await setup.database.insert(taskReviewCycles).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "codex", executorEffort: "high", tasksFolder: "docs/specs/test", partial: false, state: "caveats", round: 2 }).returning();
      const dao = new DrizzleNotificationRelevanceDao(setup.database); const delivery = { kind: "EV-05", taskId: setup.taskId, refs: { cycleId: cycle.id, round: 2 } } as never;
      expect(await dao.isStillRelevant(delivery)).toBe(true);
      for (const refs of [{ cycleId: cycle.id, round: 1 }, { cycleId: cycle.id }, { round: 2 }]) expect(await dao.isStillRelevant({ kind: "EV-05", taskId: setup.taskId, refs } as never)).toBe(false);
      await setup.database.update(taskReviewCycles).set({ state: "approved" }).where(eq(taskReviewCycles.id, cycle.id));
      expect(await dao.isStillRelevant(delivery)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
  it("cancels criteria and route prompts after their cards are decided", async () => {
    const setup = await publishedTask(); try {
      await seedReview(setup);
      const [decision] = await setup.database.select().from(taskPlanningDecisions);
      const sessionId = crypto.randomUUID();
      await setup.database.insert(taskTerminalSessions).values({ id: sessionId, taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decision.id, route: "direct_execution", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/task", dirty: false, status: "ended" });
      const artifactId = crypto.randomUUID();
      await setup.database.insert(taskArtifacts).values({ id: artifactId, taskId: setup.taskId, projectId: setup.project.id, relativePath: "docs/specs/test/criterios.md" });
      const [criteria] = await setup.database.insert(taskAcceptanceCriteria).values({ taskId: setup.taskId, planningDecisionId: decision.id, sessionId, path: "docs/specs/test/criterios.md", artifactId, artifactVersion: 1 }).returning();
      const [route] = await setup.database.insert(taskRouteSwitches).values({ taskId: setup.taskId, planningDecisionId: decision.id, sessionId, fromRoute: "tech_spec", toRoute: "direct_execution", summary: "Escopo simples", reasons: ["Poucas mudanças"] }).returning();
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const criteriaDelivery = { kind: "EV-03", taskId: setup.taskId, refs: { criteriaId: criteria.id } } as never;
      const routeDelivery = { kind: "EV-04", taskId: setup.taskId, refs: { routeSwitchId: route.id } } as never;
      expect(await dao.isStillRelevant(criteriaDelivery)).toBe(true);
      expect(await dao.isStillRelevant(routeDelivery)).toBe(true);
      const requestKey = crypto.randomUUID();
      await setup.database.update(taskAcceptanceCriteria).set({ status: "approved", decidedByUserId: setup.ownerId, decidedAt: new Date(), decisionRequestKey: requestKey }).where(eq(taskAcceptanceCriteria.id, criteria.id));
      await setup.database.update(taskRouteSwitches).set({ status: "confirmed", decidedByUserId: setup.ownerId, decidedAt: new Date(), decisionRequestKey: requestKey }).where(eq(taskRouteSwitches.id, route.id));
      expect(await dao.isStillRelevant(criteriaDelivery)).toBe(false);
      expect(await dao.isStillRelevant(routeDelivery)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
});
