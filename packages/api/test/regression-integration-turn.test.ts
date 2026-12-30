import { mkdir, utimes, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RegressionStageLoader } from "../src/application/services/review/regressionStageLoader";
import { FsCheckoutFileReader } from "../src/infra/terminal/fsCheckoutFileReader";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { RegressionStepTurn } from "../src/application/services/review/regressionStepTurn";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { openSession, worktreeWorld } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("regression integration turn", () => {
  it("starts the regression after the integration is validated", async () => {
    const world = await worktreeWorld();
    const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({
      taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: machineIdentity(), startedBy: world.setup.ownerId,
      requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" },
      executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/test", partial: false,
      basis: "tasks", criteriaId: null, kind: "regression", stepRole: "integrate",
    });
    const at = new Date("2026-12-29T12:00:00Z");
    const sessionId = crypto.randomUUID();
    const reviewSessionId = crypto.randomUUID();
    const running = { ...cycle, state: "executing" as const, stepRole: "integrate" as const, stepStartedAt: at, executeSessionId: sessionId, reviewSessionId };
    const transition = vi.fn(async ({ next }: { next: { state: string; stepRole: string; round: number; stepStartedAt: Date | null; codeTree: string | null; failure: string | null } }) => ({ ...running, ...next }));
    const send = vi.fn();
    const turn = new RegressionStepTurn({
      cycles: { sessionTurn: async () => ({ taskId: cycle.taskId, projectId: cycle.projectId, checkoutPath: world.worktree, status: "running", interruptRequestedAt: null, endRequestedAt: null, endedAt: null, launchFailedAt: null, launchError: null, lastSignalAt: at, lastTurnEndedAt: new Date(at.getTime() + 1000), usageLimitNote: null, accountChanged: false, pending: false, edits: [] }), transition } as never,
      loader: { integration: async () => ({ ok: true as const, stage: "integrada" as const, reportPath: "docs/specs/test/regressao/integracao-x.md", reason: null, counts: { feature: 0, base: 0, unstable: 0 }, reportContent: "| Arquivo | Decisão | Motivo |\n| --- | --- | --- |\n| src/a.ts | combinado | mantive as duas alterações |" }) } as never,
      finisher: { finish: vi.fn() }, messenger: { send }, open: { open: vi.fn() }, base: { integrate: vi.fn() },
      resolution: { complete: async () => ({ kind: "ready" as const, codeTree: "tree-resolved" }) }, now: () => new Date(at.getTime() + 2000), log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } as never,
    });
    await turn.run(running);
    expect(transition).toHaveBeenCalledWith(expect.objectContaining({ next: expect.objectContaining({ state: "reviewing", stepRole: "regression", round: 1, codeTree: "tree-resolved" }) }));
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ role: "regression", sessionId: reviewSessionId }));
  });
});

const FOLDER = "docs/specs/test";
const CURRENT = `${FOLDER}/regressao/integracao-atual.md`;
const STARTED = new Date("2026-12-29T12:00:00Z");
const TABLE = "## Conflitos\n\n| Arquivo | Decisão | Motivo |\n| --- | --- | --- |\n| src/a.ts | combinado | mantive as duas |\n";

async function loadIntegration(input: { declared: string; reportWrittenAt?: Date; open?: boolean }) {
  const world = await worktreeWorld();
  await openSession(world);
  const write = async (path: string, content: string, at: Date) => {
    await mkdir(dirname(join(world.worktree, path)), { recursive: true });
    await writeFile(join(world.worktree, path), content);
    await utimes(join(world.worktree, path), at, at);
  };
  const later = new Date(STARTED.getTime() + 60_000);
  await write(`${FOLDER}/regressao/etapa.md`, `etapa: integrada\nrelatorio: ${input.declared}\n`, later);
  await write(input.declared, TABLE, input.reportWrittenAt ?? later);
  const loader = new RegressionStageLoader({ cycles: {} as never, files: new FsCheckoutFileReader(), captureStop: vi.fn(), integrations: { listForCycle: async () => (input.open === false ? [] : [{ id: "atual", result: "resolving" }]) as never } });
  const cycle = { id: "cycle", tasksFolder: FOLDER, stepStartedAt: STARTED, executeSessionId: "session" } as never;
  return loader.integration(cycle, { checkoutPath: world.worktree, edits: [] } as never);
}

describe("regression integration report", () => {
  it("accepts the report of the current integration written during the step", async () => {
    expect(await loadIntegration({ declared: CURRENT })).toMatchObject({ ok: true, stage: "integrada", reportPath: CURRENT, reportContent: TABLE });
  });

  it.each([`${FOLDER}/regressao/integracao-anterior.md`, `${FOLDER}/notas.md`])("refuses the report at %s with the expected path", async (declared) => {
    expect(await loadIntegration({ declared })).toEqual({ ok: false, reason: `A sessão de integração não informou o relatório desta integração: ${CURRENT}.` });
  });

  it("refuses a report that was not updated during the step", async () => {
    const result = await loadIntegration({ declared: CURRENT, reportWrittenAt: new Date(STARTED.getTime() - 60_000) });
    expect(result).toEqual({ ok: false, reason: `O relatório ${CURRENT} não foi atualizado neste passo.` });
  });

  it("refuses when no integration is open", async () => {
    expect(await loadIntegration({ declared: CURRENT, open: false })).toEqual({ ok: false, reason: "Não há integração em andamento para conferir." });
  });
});
