import { afterEach, describe, expect, it, vi } from "vitest";
import { RegressionStepActions } from "../src/application/services/review/regressionStepActions";
import { RegressionStepTurn } from "../src/application/services/review/regressionStepTurn";
import type { ReviewCycleRecord } from "../src/application/database/dao/reviewCycleDao";
import type { BaseIntegrationRecord } from "../src/application/database/dao/baseIntegrationDao";
import { eq } from "drizzle-orm";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { correctionBeforeConflict } from "./regression-integration-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const AT = new Date("2026-12-29T12:00:00Z");
const PROMPT_PATH = "src/a.ts";
const integration = { id: "integration-2", baseBranch: "main", files: [{ path: PROMPT_PATH, decision: null, reason: null }] } as unknown as BaseIntegrationRecord;
const conflict = { kind: "conflict" as const, integration, issueNumber: 41 };

function cycleOf(patch: Partial<ReviewCycleRecord>) {
  return { id: "cycle-1", taskId: "task-1", projectId: "project-1", startedBy: "user-1", kind: "regression", tasksFolder: "docs/specs/test", round: 1, attempt: 0, revision: 3, state: "failed", stepRole: "integrate", stepStartedAt: AT, pendingAction: null, reviewSessionId: "review-1", executeSessionId: "execute-1", ...patch } as ReviewCycleRecord;
}

function world(cycle: ReviewCycleRecord, session: { status?: string; accountChanged?: boolean } = {}) {
  const transition = vi.fn(async ({ next }: { next: object }) => ({ ...cycle, ...next }) as ReviewCycleRecord);
  const open = { open: vi.fn(async () => "session") };
  const messenger = { send: vi.fn() };
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() } as never;
  const turn = { status: "waiting", pending: false, lastTurnEndedAt: new Date(AT.getTime() + 1000), accountChanged: false, edits: [], ...session };
  const openRound = vi.fn();
  const cycles = { transition, sessionTurn: async () => turn, roundReviewReport: vi.fn(), previousReportPath: vi.fn(), openRound, recordReview: vi.fn(), recordExecution: vi.fn() } as never;
  return { transition, open, messenger, log, cycles, openRound };
}

describe("passo de integração no ciclo da Regressão", () => {
  it.each(["integrate", "regression"] as const)("V-05i tentar de novo (%s) integra antes da suíte e reabre a resolução", async (stepRole) => {
    const cycle = cycleOf({ stepRole, pendingAction: "retry" });
    const { transition, open, messenger, log, cycles } = world(cycle, { status: "ended" });
    const integrate = vi.fn(async () => conflict);
    await new RegressionStepActions({ cycles, open, messenger, log, base: { integrate }, code: { current: async () => null }, finish: vi.fn(), now: () => AT }).run(cycle, "retry");
    expect(integrate).toHaveBeenCalledWith(expect.objectContaining({ round: 1 }));
    expect(transition).toHaveBeenCalledWith(expect.objectContaining({ next: expect.objectContaining({ state: "executing", stepRole: "integrate", executeSessionId: null }) }));
    expect(open.open).toHaveBeenCalledWith(expect.objectContaining({ role: "integrate", prompt: expect.stringContaining(PROMPT_PATH) }));
    expect(messenger.send).not.toHaveBeenCalled();
  });

  it("V-05u conflito depois da correção abre a resolução na rodada seguinte, sem rodar a suíte", async () => {
    const cycle = cycleOf({ state: "executing", stepRole: "execute" });
    const { transition, open, messenger, log, cycles } = world(cycle, { status: "ended" });
    const loader = { execution: async () => ({ ok: true, stage: "regressao" }) } as never;
    await new RegressionStepTurn({ cycles, loader, open, messenger, log, finisher: { finish: vi.fn() }, base: { integrate: vi.fn(async () => conflict) }, now: () => AT }).run(cycle);
    expect(transition).toHaveBeenCalledWith(expect.objectContaining({ next: expect.objectContaining({ state: "executing", stepRole: "integrate", round: 2 }) }));
    expect(open.open).toHaveBeenCalledWith(expect.objectContaining({ role: "integrate" }));
    expect(messenger.send).not.toHaveBeenCalled();
  });

  it("V-05u pede a resolução à sessão de correção que ainda serve", async () => {
    const cycle = cycleOf({ state: "executing", stepRole: "execute" });
    const { transition, open, messenger, log, cycles, openRound } = world(cycle);
    const loader = { execution: async () => ({ ok: true, stage: "regressao" }) } as never;
    await new RegressionStepTurn({ cycles, loader, open, messenger, log, finisher: { finish: vi.fn() }, base: { integrate: vi.fn(async () => conflict) }, now: () => AT }).run(cycle);
    expect(transition).toHaveBeenCalledWith(expect.objectContaining({ next: expect.objectContaining({ stepRole: "integrate", round: 2, executeSessionId: "execute-1" }) }));
    expect(openRound).toHaveBeenCalledWith({ cycleId: "cycle-1", number: 2, reviewSessionId: "review-1", executeSessionId: "execute-1" });
    expect(messenger.send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ role: "integrate", sessionId: "execute-1", round: 2, content: expect.stringContaining(PROMPT_PATH) }));
    expect(open.open).not.toHaveBeenCalled();
  });

  it.each([
    ["terminou", { status: "ended" }],
    ["falhou ao abrir", { status: "launch_failed" }],
    ["é de outra conta", { accountChanged: true }],
  ])("abre uma sessão nova quando a de correção %s", async (_name, session) => {
    const cycle = cycleOf({ stepRole: "integrate", pendingAction: "retry" });
    const { transition, open, messenger, log, cycles } = world(cycle, session);
    await new RegressionStepActions({ cycles, open, messenger, log, base: { integrate: vi.fn(async () => conflict) }, code: { current: async () => null }, finish: vi.fn(), now: () => AT }).run(cycle, "retry");
    expect(transition).toHaveBeenCalledWith(expect.objectContaining({ next: expect.objectContaining({ executeSessionId: null }) }));
    expect(open.open).toHaveBeenCalledOnce();
    expect(messenger.send).not.toHaveBeenCalled();
  });
});

describe("passo de integração com worker, Postgres e git", () => {
  it("V-05u pede à sessão de correção que ainda serve e só abre outra depois que ela termina", async () => {
    const world = await correctionBeforeConflict();
    const correction = (await world.current()).executeSessionId!;
    await world.advanceBase();
    await world.until(async () => (await world.current()).stepRole === "integrate");
    expect(await world.current()).toMatchObject({ state: "executing", round: 2, executeSessionId: correction });
    expect(await world.sessions()).toHaveLength(1);
    expect((await world.messagesTo(correction)).filter((message) => message.content.includes("Resolva os conflitos"))).toHaveLength(1);
    await world.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: world.clock.now() }).where(eq(taskTerminalSessions.id, correction));
    await world.until(async () => (await world.current()).state === "failed");
    await world.retry();
    await world.until(async () => (await world.sessions()).length === 2);
    const reopened = await world.current();
    expect(reopened).toMatchObject({ state: "executing", stepRole: "integrate" });
    expect(reopened.executeSessionId).not.toBe(correction);
  }, 60_000);
});
