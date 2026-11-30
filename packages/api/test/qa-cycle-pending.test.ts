import { afterEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { taskReviewCycles, taskTerminalEvents, taskTerminalRequests, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("QA cycle pending interactions", () => {
  it("V-06f does not read or advance planning while the QA session has an unanswered question", async () => {
    const world = await qaCycleWorkerWorld(() => [QUESTION, ...writePlan()], { permissions: undefined });
    const sessionId = await startAskAll(world);
    const [request] = await pending(world, sessionId);
    expect(request).toMatchObject({ kind: "question", status: "pending" });
    for (let tick = 0; tick < 3; tick += 1) { world.clock.advance(60_000); await cycle(world); }
    expect(await row(world)).toMatchObject({ state: "reviewing", stepRole: "qa_plan", round: 1 });
    expect(await stageEdits(world, sessionId)).toHaveLength(0);
    await answer(world, request!.id, { answers: { [QUESTION_TEXT]: "Continuar" } });
    await untilPlanned(world);
    expect(await row(world)).toMatchObject({ state: "reviewing", stepRole: "qa", round: 1, reviewSessionId: sessionId });
  });

  it("V-06f does not advance while a QA tool permission is pending", async () => {
    const permission: ScriptStep = { kind: "permission", toolName: "Bash", input: { command: "pnpm dev" } };
    const world = await qaCycleWorkerWorld(() => [permission, ...writePlan()], { permissions: undefined });
    const sessionId = await startAskAll(world);
    const [request] = await pending(world, sessionId);
    expect(request).toMatchObject({ kind: "permission", status: "pending" });
    expect(await stageEdits(world, sessionId)).toHaveLength(0);
    await answer(world, request!.id, { decision: "allow" });
    await untilPlanned(world);
    expect(await row(world)).toMatchObject({ state: "reviewing", stepRole: "qa", round: 1, reviewSessionId: sessionId });
  });
});

const QUESTION_TEXT = "Posso seguir com o QA?";
const QA_STAGE = "docs/specs/login/qa/etapa.md";
const QUESTION: ScriptStep = { kind: "ask", questions: [{ question: QUESTION_TEXT, header: "QA", multiSelect: false, options: [{ label: "Continuar", description: "Continuar o plano" }] }] };

function writePlan(): ScriptStep[] { return [{ kind: "write_file", path: QA_STAGE, content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" }]; }

async function startAskAll(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>) {
  await cycle(world);
  const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
  await world.setup.database.update(taskTerminalSessions).set({ permissionMode: "ask_all" }).where(eq(taskTerminalSessions.id, session!.id));
  await cycle(world);
  return session!.id;
}

async function pending(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, sessionId: string) {
  return world.setup.database.select().from(taskTerminalRequests).where(and(eq(taskTerminalRequests.sessionId, sessionId), eq(taskTerminalRequests.status, "pending")));
}

async function stageEdits(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, sessionId: string) {
  return world.setup.database.select().from(taskTerminalEvents).where(and(eq(taskTerminalEvents.sessionId, sessionId), eq(taskTerminalEvents.kind, "file_edit"), eq(taskTerminalEvents.path, QA_STAGE)));
}

async function answer(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, requestId: string, value: unknown) {
  await new DrizzleSessionRequestDao(world.setup.database).answerIfPending({ requestId, answer: value, answeredBy: world.setup.ownerId, at: world.clock.now() });
}

async function untilPlanned(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>) {
  for (let count = 0; count < 6; count += 1) { world.clock.advance(1_000); await cycle(world); if ((await row(world)).stepRole === "qa") return; }
  throw new Error("O planejamento QA não foi retomado após resolver a pendência.");
}

async function row(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>) {
  return (await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id)))[0]!;
}
