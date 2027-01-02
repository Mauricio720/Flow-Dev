import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskMapContextDeliveries, taskMapContexts, taskMapProposalRuns, taskMapReconciliations } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { successionWorld, SUCCESSION_AT } from "./session-succession-support";

afterEach(closeTaskFixture);

describe("map context on session succession", () => {
  it("V-04g copies the delivered version and its missing guides into the successor transaction", async () => {
    const { runningSession, dao, successor, setup, sessionById } = await successionWorld();
    const old = await runningSession({ purpose: "review" });
    const [context] = await setup.database.insert(taskMapContexts).values({ taskId: setup.taskId, number: 1, contentHash: "a".repeat(64), content: "Map snapshot" }).returning();
    await setup.database.insert(taskMapContextDeliveries).values({ contextId: context!.id, sessionId: old.id, missingGuides: ["docs/spec.md"] });
    const next = successor();
    expect(await dao.succeed({ oldSessionId: old.id, oldStatus: "ended", reason: "limite", at: SUCCESSION_AT, successor: next })).toEqual({ successorId: next.id });
    expect(await sessionById(next.id)).toMatchObject({ continuesSessionId: old.id, purpose: "review" });
    const deliveries = await setup.database.select().from(taskMapContextDeliveries);
    expect(deliveries).toHaveLength(2);
    expect(deliveries.find((delivery) => delivery.sessionId === next.id)).toMatchObject({ contextId: context!.id, missingGuides: ["docs/spec.md"] });
  });

  it("B-15 relinks the map proposal run so the successor session owns its report", async () => {
    const { setup, runningSession, succeed } = await successionWorld();
    const old = await runningSession({ purpose: "map_reconciliation" });
    const [reconciliation] = await setup.database.insert(taskMapReconciliations).values({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 0 }).returning();
    const [run] = await setup.database.insert(taskMapProposalRuns).values({ reconciliationId: reconciliation!.id, request: "Propor", hostId: old.hostId, agent: "codex", model: "gpt-6.1", effort: "high", state: "generating", sessionId: old.id }).returning();
    const successorId = ((await succeed(old.id)) as { successorId: string }).successorId;
    const [after] = await setup.database.select().from(taskMapProposalRuns).where(eq(taskMapProposalRuns.id, run!.id));
    expect(after).toMatchObject({ sessionId: successorId, state: "generating" });
  });
});
