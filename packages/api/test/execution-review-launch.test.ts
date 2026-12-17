import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import type { CodexStatus } from "../src/application/terminal/codexCatalog";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { taskExecutionReviews, taskPlanningDecisions, taskTerminalSessions, taskWorktreeChoices, tasks } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { publishedTask, seedReview } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";
import { terminalHarness } from "./terminal-harness";
import { approvedWork, cleanupTerminalFolders, gitClone, linkClone, openInput } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const CODEX_CHOICE = { agent: "codex" as const, model: "gpt-5", effort: "high" };
const CODEX_STATUS: CodexStatus = { available: true, reason: null, version: "0.9", refreshedAt: "2026-12-16T10:00:00Z", models: [{ id: "gpt-5", label: "GPT-5", isDefault: true, efforts: ["high"], defaultEffort: "high" }] };

async function launchWorld(prepare: "direct" | "prd") {
  const setup = prepare === "direct" ? await directSetup() : await approvedWork();
  await linkClone(setup, await gitClone());
  const harness = await terminalHarness(setup, { codexProbe: { read: async () => CODEX_STATUS } });
  await new DrizzleSessionHostDao(setup.database).publishCodexStatus({ hostId: machineIdentity(), status: CODEX_STATUS });
  const open = (purpose: Record<string, unknown>) => harness.caller.terminal.open({ ...openInput(setup), purpose } as never);
  const reviews = () => setup.database.select().from(taskExecutionReviews);
  const sessions = () => setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.taskId, setup.taskId));
  return { setup, open, reviews, sessions };
}

async function directSetup() {
  const setup = await publishedTask();
  await seedReview(setup, { recommendedRoute: "direct_execution", selectedRoute: "direct_execution", complexity: "low" });
  const [planning] = await setup.database.select().from(taskPlanningDecisions);
  await setup.database.update(taskPlanningDecisions).set({ status: "approved", approvedByUserId: setup.ownerId, approvedAt: new Date("2026-12-16T09:00:00Z") }).where(eq(taskPlanningDecisions.id, planning!.id));
  await setup.database.update(tasks).set({ planningStatus: "approved", planningDecisionId: planning!.id }).where(eq(tasks.id, setup.taskId));
  await setup.database.insert(taskWorktreeChoices).values({ taskId: setup.taskId, mode: "checkout", chosenByUserId: setup.ownerId });
  return setup;
}

describe("execution review choice on opening", () => {
  it("V-04a records the same-model reviewer by default for a direct session", async () => {
    const world = await launchWorld("direct");
    const { sessionId } = await world.open({ kind: "route" });
    const [review] = await world.reviews();
    expect(review).toMatchObject({ executionSessionId: sessionId, taskId: world.setup.taskId, reviewerMode: "same", reviewerAgent: null, reviewerModel: null, reviewerEffort: null, state: "implementing", round: 0 });
  });

  it("V-04b records the chosen agent, model and effort and nothing for a Tech Spec route session", async () => {
    const direct = await launchWorld("direct");
    const { sessionId } = await direct.open({ kind: "route", reviewer: { mode: "other", choice: CODEX_CHOICE } });
    expect((await direct.reviews())[0]).toMatchObject({ executionSessionId: sessionId, reviewerMode: "other", reviewerAgent: "codex", reviewerModel: "gpt-5", reviewerEffort: "high" });
  });

  it("V-04b does not record a reviewer for a session of another route", async () => {
    const other = await launchWorld("prd");
    await other.open({ kind: "route", reviewer: { mode: "other", choice: CODEX_CHOICE } });
    expect(await other.reviews()).toEqual([]);
    expect(await other.sessions()).toHaveLength(1);
  });

  it("V-04c refuses a reviewer model that left the catalog without opening or recording anything", async () => {
    const world = await launchWorld("direct");
    const attempt = await world.open({ kind: "route", reviewer: { mode: "other", choice: { ...CODEX_CHOICE, model: "gpt-4" } } }).then(() => null, (error: { message: string }) => error);
    expect(attempt?.message).toBe("O modelo gpt-4 não está mais disponível no Codex. Troque o modelo da revisão.");
    expect(await world.sessions()).toEqual([]);
    expect(await world.reviews()).toEqual([]);
  });
});
