import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskExecutionReviews, taskManualTestGuides, taskPublications, taskReviewCycles, taskReviewFixBatches, taskReviewFixLabels, taskReviewRounds, taskRouteSwitches, taskSessionPlanRuns, taskTerminalMessages } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { seedAttachment } from "./terminal-execution-support";
import { seedCycle, seedFixRows, seedGuide, seedPlanItem, seedPlanRun, seedPublication, seedRound } from "./session-succession-owners-support";
import { successionWorld } from "./session-succession-support";

afterEach(closeTaskFixture);

describe("session succession relinks every owner of the old session", () => {
  it("V-04d points the plan run at the successor and copies the plan item", async () => {
    const { setup, runningSession, succeed, sessionById } = await successionWorld();
    const { plan, item } = await seedPlanItem(setup);
    const old = await runningSession({ purpose: "plan_item", planItemId: item.id });
    const run = await seedPlanRun(setup, { planId: plan.id, itemId: item.id, sessionId: old.id });
    const result = await succeed(old.id);
    const successorId = (result as { successorId: string }).successorId;
    const [after] = await setup.database.select().from(taskSessionPlanRuns).where(eq(taskSessionPlanRuns.id, run.id));
    expect(after?.currentSessionId).toBe(successorId);
    expect(await sessionById(successorId)).toMatchObject({ planItemId: item.id, purpose: "plan_item" });
  });

  it("V-04e relinks only the review or execute column that pointed at the old session, in cycles and rounds", async () => {
    const { setup, runningSession, succeed, sessionById } = await successionWorld();
    const other = await runningSession();
    const reviewing = await runningSession({ purpose: "review" });
    const cycle = await seedCycle(setup, { reviewSessionId: reviewing.id, executeSessionId: other.id });
    await seedRound(setup, { cycleId: cycle.id, reviewSessionId: reviewing.id, executeSessionId: other.id });
    await setup.database.update(taskReviewCycles).set({ state: "stopped" }).where(eq(taskReviewCycles.id, cycle.id));
    const successorId = ((await succeed(reviewing.id)) as { successorId: string }).successorId;
    const [cycleAfter] = await setup.database.select().from(taskReviewCycles);
    const [roundAfter] = await setup.database.select().from(taskReviewRounds);
    expect(cycleAfter).toMatchObject({ reviewSessionId: successorId, executeSessionId: other.id });
    expect(roundAfter).toMatchObject({ reviewSessionId: successorId, executeSessionId: other.id });
    const executing = await runningSession({ purpose: "review_execute", reviewCycleId: cycle.id });
    await setup.database.update(taskReviewCycles).set({ executeSessionId: executing.id }).where(eq(taskReviewCycles.id, cycle.id));
    const executeSuccessor = ((await succeed(executing.id)) as { successorId: string }).successorId;
    const [executeAfter] = await setup.database.select().from(taskReviewCycles);
    expect(executeAfter).toMatchObject({ reviewSessionId: successorId, executeSessionId: executeSuccessor });
    expect(await sessionById(executeSuccessor)).toMatchObject({ reviewCycleId: cycle.id });
  });

  it("V-04f relinks the fix batch and the fix label", async () => {
    const { setup, runningSession, succeed } = await successionWorld();
    const old = await runningSession({ purpose: "review_execute" });
    const cycle = await seedCycle(setup);
    await seedFixRows(setup, { cycleId: cycle.id, sessionId: old.id });
    const successorId = ((await succeed(old.id)) as { successorId: string }).successorId;
    const [batch] = await setup.database.select().from(taskReviewFixBatches);
    const [label] = await setup.database.select().from(taskReviewFixLabels);
    expect([batch?.sessionId, label?.sessionId]).toEqual([successorId, successorId]);
  });

  it("V-04g relinks the publication", async () => {
    const { setup, runningSession, succeed } = await successionWorld();
    const old = await runningSession({ purpose: "publish" });
    await seedPublication(setup, old.id);
    const successorId = ((await succeed(old.id)) as { successorId: string }).successorId;
    const [row] = await setup.database.select().from(taskPublications);
    expect(row?.sessionId).toBe(successorId);
  });

  it("V-04h relinks the manual test guide session and keeps the source session", async () => {
    const { setup, runningSession, succeed } = await successionWorld();
    const source = await runningSession();
    const old = await runningSession({ purpose: "manual_test" });
    await seedGuide(setup, { sessionId: old.id, sourceSessionId: source.id });
    const successorId = ((await succeed(old.id)) as { successorId: string }).successorId;
    const [row] = await setup.database.select().from(taskManualTestGuides);
    expect(row).toMatchObject({ sessionId: successorId, sourceSessionId: source.id });
  });

  it("V-04i relinks the execution session or the reviewer session only where each points at the old one", async () => {
    const { setup, runningSession, succeed } = await successionWorld();
    const execution = await runningSession({ route: "direct_execution" });
    const reviewer = await runningSession({ purpose: "execution_review" });
    await setup.database.insert(taskExecutionReviews).values({ taskId: setup.taskId, executionSessionId: execution.id, reviewerMode: "same", reviewerSessionId: reviewer.id });
    const reviewerSuccessor = ((await succeed(reviewer.id)) as { successorId: string }).successorId;
    const [first] = await setup.database.select().from(taskExecutionReviews);
    expect(first).toMatchObject({ executionSessionId: execution.id, reviewerSessionId: reviewerSuccessor });
    const executionSuccessor = ((await succeed(execution.id)) as { successorId: string }).successorId;
    const [second] = await setup.database.select().from(taskExecutionReviews);
    expect(second).toMatchObject({ executionSessionId: executionSuccessor, reviewerSessionId: reviewerSuccessor });
  });

  it("V-04j leaves messages and attachments with the old session", async () => {
    const { setup, runningSession, succeed } = await successionWorld();
    const old = await runningSession();
    await setup.database.insert(taskTerminalMessages).values({ sessionId: old.id, role: "user", content: "oi" });
    await seedAttachment(setup, { sessionId: old.id, name: "tela.png", contentType: "image/png", byteSize: 10 });
    const successorId = ((await succeed(old.id)) as { successorId: string }).successorId;
    const messages = await setup.database.select().from(taskTerminalMessages);
    expect(messages.map((row) => row.sessionId)).toEqual([old.id]);
    const attachments = await setup.client`select session_id from task_terminal_attachments`;
    expect(attachments.map((row) => row.session_id)).toEqual([old.id]);
    expect(successorId).not.toBe(old.id);
  });
});
