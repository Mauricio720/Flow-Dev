import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { FsManualTestReportFiles } from "../src/infra/manual-test/fsManualTestReportFiles";
import { taskManualTestGuides, taskTerminalSessions } from "../src/infra/database/schema";
import { ManualTestGuideStep } from "../src/application/services/manual-test/manualTestGuideStep";
import { ManualTestLog } from "../src/application/services/manual-test/manualTestLog";
import type { SessionLog } from "../src/application/services/terminal/sessionLog";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";
import { validManualTestReport } from "./manual-test-guide-step-test-support";
const folders: string[] = [];

afterEach(async () => {
  await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })));
  await closeTaskFixture();
});

describe("ManualTestGuideStep", () => {
  it("stores a valid report, removes its file, and requests session end", async () => {
    const setup = await stepWorld({ status: "waiting", lastTurnEndedAt: new Date("2026-12-09T12:00:00.000Z") });
    const report = validManualTestReport("1. Aplicar o filtro. Resultado: lista apenas itens ativos.");
    await setup.writeGuide(setup.guide.id, report);
    await setup.step.run();
    await expect(setup.guides.findLatestReady(setup.setup.taskId)).resolves.toMatchObject({ state: "ready", content: report, prepareSteps: { url: "http://localhost:3000/settings", steps: ["pnpm dev"] } });
    await expect(readFile(setup.reportPath(setup.guide.id), "utf8")).rejects.toMatchObject({ code: "ENOENT" });
    expect(setup.endRequests).toEqual([setup.session.id]);
    expect(setup.events).toContain("manual_test.finished");
  });
  it("fails when the report is missing and ignores a file for another guide id", async () => {
    const setup = await stepWorld({ status: "waiting", lastTurnEndedAt: new Date("2026-12-09T12:00:00.000Z") });
    const otherId = "22222222-2222-4222-8222-222222222222";
    await setup.writeGuide(otherId, validManualTestReport("Outro relatório."));
    await setup.step.run();
    await expect(setup.guides.findLatest(setup.setup.taskId)).resolves.toMatchObject({ state: "failed", reason: "A sessão terminou sem as instruções." });
    await expect(readFile(setup.reportPath(otherId), "utf8")).resolves.toContain("Outro relatório.");
    expect(setup.endRequests).toEqual([setup.session.id]);
  });
  it("stores the interruption reason and ignores asking or pending sessions", async () => {
    const interrupted = await stepWorld({ status: "interrupted", usageLimitNote: { content: "Limite de uso atingido.", at: new Date(Date.now() + 60_000) } });
    await interrupted.step.run();
    await expect(interrupted.guides.findLatest(interrupted.setup.taskId)).resolves.toMatchObject({ state: "failed", reason: "Limite de uso atingido." });
    await closeTaskFixture();
    const asking = await stepWorld({ status: "asking" });
    await asking.step.run();
    await expect(asking.guides.findLatest(asking.setup.taskId)).resolves.toMatchObject({ state: "generating" });
    const pending = await stepWorld({ status: "waiting", pending: true, lastTurnEndedAt: new Date("2026-12-09T12:00:00.000Z") });
    await pending.step.run();
    await expect(pending.guides.findLatest(pending.setup.taskId)).resolves.toMatchObject({ state: "generating" });
  });
  it("promotes and launches the single queued guide after the current one finishes", async () => {
    const setup = await stepWorld({ status: "waiting", lastTurnEndedAt: new Date("2026-12-09T12:00:00.000Z") });
    const queued = await setup.guides.insert({ taskId: setup.setup.taskId, projectId: setup.setup.project.id, hostId: "host-manual-test", trigger: "review_fixed", sourceSessionId: setup.session.id, sourceCycleId: null, actorId: setup.setup.ownerId, agent: "claude", model: "opus", effort: "high", state: "queued" });
    await setup.writeGuide(setup.guide.id, validManualTestReport("1. Conferir o resultado esperado."));
    await setup.step.run();
    await expect(setup.guides.findLatest(setup.setup.taskId)).resolves.toMatchObject({ id: queued!.id, state: "generating", sessionId: expect.any(String), startedAt: expect.any(Date) });
    expect(setup.launchedSessions).toHaveLength(1);
  });
  it("fails an unattached generation after its timeout and launches the queued guide", async () => {
    const setup = await stepWorld({ status: "waiting", lastTurnEndedAt: new Date("2026-12-09T12:00:00.000Z") });
    const oldStartedAt = new Date("2026-12-09T11:00:00.000Z");
    await setup.setup.database.update(taskManualTestGuides).set({ sessionId: null, startedAt: oldStartedAt }).where(eq(taskManualTestGuides.id, setup.guide.id));
    const queued = await setup.guides.insert({ taskId: setup.setup.taskId, projectId: setup.setup.project.id, hostId: "host-manual-test", trigger: "review_fixed", sourceSessionId: setup.session.id, sourceCycleId: null, actorId: setup.setup.ownerId, agent: "claude", model: "opus", effort: "high", state: "queued" });
    await setup.step.run();
    await expect(setup.guides.findLatest(setup.setup.taskId)).resolves.toMatchObject({ id: queued!.id, state: "generating", sessionId: expect.any(String) });
    await expect(setup.setup.database.select().from(taskManualTestGuides).where(eq(taskManualTestGuides.id, setup.guide.id))).resolves.toMatchObject([{ state: "failed", reason: "Não foi possível abrir a sessão de teste manual." }]);
    expect(setup.launchedSessions).toHaveLength(1);
  });
});

async function stepWorld(overrides: Record<string, unknown>) {
  const setup = await world();
  const folder = await mkdtemp(join(tmpdir(), "manual-test-step-"));
  folders.push(folder);
  const [session] = await setup.setup.database.insert(taskTerminalSessions).values(sessionValues(setup.setup, setup.decisionId, { purpose: "manual_test" })).returning();
  const guides = new DrizzleManualTestGuideDao(setup.setup.database);
  const inserted = await guides.insert({ taskId: setup.setup.taskId, projectId: setup.setup.project.id, hostId: "host-manual-test", trigger: "tasks_completed", sourceSessionId: null, sourceCycleId: null, actorId: setup.setup.ownerId, agent: "claude", model: "opus", effort: "high", state: "generating" });
  await guides.attachSession({ id: inserted!.id, sessionId: session!.id, revision: inserted!.revision });
  const guide = await guides.findLatest(setup.setup.taskId);
  const endRequests: string[] = [];
  const launchedSessions: string[] = [];
  const events: string[] = [];
  const logger: SessionLog = { info: (event) => events.push(event), error: (event) => events.push(event) };
  const turn = { taskId: setup.setup.taskId, projectId: setup.setup.project.id, checkoutPath: folder, status: "waiting", interruptRequestedAt: null, endRequestedAt: null, endedAt: null, launchFailedAt: null, launchError: null, lastSignalAt: new Date(), lastTurnEndedAt: new Date(), usageLimitNote: null, accountChanged: false, pending: false, edits: [], ...overrides };
  const launchNext = async (taskId: string) => {
    const next = await guides.promoteQueued(taskId);
    if (!next) return null;
    const [nextSession] = await setup.setup.database.insert(taskTerminalSessions).values(sessionValues(setup.setup, setup.decisionId, { purpose: "manual_test", agent: next.agent, model: next.model, effort: next.effort })).returning();
    await guides.attachSession({ id: next.id, sessionId: nextSession!.id, revision: next.revision });
    launchedSessions.push(nextSession!.id);
    return next.id;
  };
  const step = new ManualTestGuideStep({ guides, sessions: { sessionTurn: async () => turn as never }, controls: { requestEnd: async (sessionId) => { endRequests.push(sessionId); return true; } }, files: new FsManualTestReportFiles(), log: new ManualTestLog(logger), hostId: "host-manual-test", now: () => new Date("2026-12-09T12:02:00.000Z"), launchNext });
  return { setup: setup.setup, decisionId: setup.decisionId, session: session!, guide: guide!, guides, folder, step, endRequests, launchedSessions, events, reportPath: (guideId: string) => join(folder, ".flow-spec", "teste-manual", `${guideId}.md`), async writeGuide(guideId: string, content: string) { const directory = join(folder, ".flow-spec", "teste-manual"); await mkdir(directory, { recursive: true }); await writeFile(join(directory, `${guideId}.md`), content, "utf8"); } };
}
