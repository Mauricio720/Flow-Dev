import { access, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AssignedIssueError } from "../src/application/services/assigned-issues/assignedIssueErrors";
import { TerminalUnavailable } from "../src/application/manual-test/desktopTestLauncher";
import { ManualTestController } from "../src/controllers/manualTestController";
import { worktreeTargetOf } from "../src/application/services/worktrees/worktreeRules";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { taskManualTestGuides } from "../src/infra/database/schema";
import { createManualTestRouter } from "../src/routers/manualTest";
import { closeTaskFixture } from "./task-api-support";
import { world } from "./terminal-tracking-support";

let folder: string | undefined;
const extraFolders: string[] = [];
afterEach(async () => { await closeTaskFixture(); await Promise.all([...(folder ? [folder] : []), ...extraFolders.splice(0)].map((path) => rm(path, { recursive: true, force: true }))); folder = undefined; });

describe("manualTest controller and router", () => {
  it("returns null without a guide and exposes latest plus the newest ready version", async () => {
    const setup = await controllerWorld();
    const caller = setup.router.createCaller(setup.context(setup.ownerId));
    await expect(caller.get(setup.scope)).resolves.toBeNull();
    const previous = await guide(setup, "ready", { url: null, steps: ["old command"] }, new Date(Date.now() - 20_000));
    await guide(setup, "generating", null, new Date(Date.now() - 10_000));
    await expect(caller.get(setup.scope)).resolves.toMatchObject({ latest: { state: "generating" }, ready: { id: previous.id, prepare: { steps: ["old command"] } }, folderAvailable: true });
  });
  it("opens only the newest ready database steps and URL for the operator", async () => {
    const setup = await controllerWorld();
    await guide(setup, "ready", { url: "http://localhost:3000/old", steps: ["old command"] }, new Date(Date.now() - 20_000));
    const latest = await guide(setup, "ready", { url: "http://localhost:3000/new", steps: ["pnpm install", "pnpm dev"] }, new Date());
    const caller = setup.router.createCaller(setup.context(setup.ownerId));
    await expect(caller.open(setup.scope)).resolves.toEqual({ steps: ["pnpm install", "pnpm dev"], url: "http://localhost:3000/new", notices: [] });
    expect(setup.launched).toEqual([{ folder: setup.folder, steps: ["pnpm install", "pnpm dev"], url: "http://localhost:3000/new" }]);
    expect(latest.state).toBe("ready");
  });
  it("opens the linked clone worktree when the task uses worktree mode", async () => {
    const setup = await controllerWorld();
    const target = worktreeTargetOf(setup.folder!, 41).path;
    await mkdir(target, { recursive: true });
    extraFolders.push(dirname(target));
    setup.setMode("worktree");
    await guide(setup, "ready", { url: null, steps: ["pnpm dev"] }, new Date());
    const caller = setup.router.createCaller(setup.context(setup.ownerId));
    await caller.open(setup.scope);
    expect(setup.launched).toEqual([{ folder: target, steps: ["pnpm dev"], url: null }]);
  });
  it("refuses readers, closed work, missing folders, and reports terminal failures", async () => {
    const setup = await controllerWorld();
    await guide(setup, "ready", { url: null, steps: [] }, new Date());
    const caller = setup.router.createCaller(setup.context(setup.ownerId));
    const reader = setup.router.createCaller(setup.context("reader"));
    await expect(reader.get(setup.scope)).resolves.toMatchObject({ latest: { state: "ready" } });
    await expect(reader.open(setup.scope)).rejects.toMatchObject({ code: "FORBIDDEN", message: "Só a pessoa operadora pode abrir o projeto para testar." });
    expect(setup.events).toContain("manual_test.open_refused");
    setup.setRemoved(new Date());
    await expect(caller.open(setup.scope)).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    setup.setRemoved(null);
    await rm(setup.folder, { recursive: true, force: true });
    await expect(caller.get(setup.scope)).resolves.toMatchObject({ folderAvailable: false });
    await expect(caller.open(setup.scope)).rejects.toMatchObject({ code: "PRECONDITION_FAILED", message: "A pasta do trabalho não existe mais nesta máquina." });
  });
  it("maps no ready version and TerminalUnavailable to PRECONDITION_FAILED", async () => {
    const setup = await controllerWorld();
    const caller = setup.router.createCaller(setup.context(setup.ownerId));
    await guide(setup, "failed", null, new Date());
    await expect(caller.open(setup.scope)).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    await guide(setup, "ready", null, new Date(Date.now() + 1_000));
    setup.launcher.open.mockRejectedValue(new TerminalUnavailable());
    await expect(caller.open(setup.scope)).rejects.toMatchObject({ code: "PRECONDITION_FAILED", message: "Não foi possível abrir um terminal nesta máquina." });
  });
});

async function controllerWorld() {
  const { setup } = await world();
  folder = await mkdtemp(join(tmpdir(), "manual-test-open-"));
  const launched: unknown[] = [];
  const events: string[] = [];
  let removedAt: Date | null = null;
  let mode = "checkout";
  const launcher = { open: vi.fn(async (input: unknown) => { launched.push(input); return { notices: [] }; }) };
  const controller = new ManualTestController({ guides: new DrizzleManualTestGuideDao(setup.database), authorization: { requireRead: async () => ({} as never), requireOperate: async ({ actorId }) => { if (actorId !== setup.ownerId) throw new AssignedIssueError("operator_required"); return {} as never; } }, worktrees: { state: async () => ({ removedAt } as never) }, stages: { taskContext: async () => ({ mode, checkoutPath: folder, checkoutRoot: folder, issueNumber: 41 }) } as never, launcher: launcher as never, folderExists: async (path) => access(path).then(() => true, () => false), log: { info: (event) => events.push(event) } });
  const context = (userId: string) => ({ principal: { userId, sessionId: "test" }, requestId: "manual-test" });
  const router = createManualTestRouter(controller);
  return { setup, folder, scope: { projectId: setup.project.id, taskId: setup.taskId }, ownerId: setup.ownerId, launched, events, launcher, context, router, setRemoved(value: Date | null) { removedAt = value; }, setMode(value: string) { mode = value; } };
}

async function guide(context: Awaited<ReturnType<typeof controllerWorld>>, state: "ready" | "generating" | "failed", prepare: { url: string | null; steps: string[] } | null, createdAt: Date) {
  const [row] = await context.setup.database.insert(taskManualTestGuides).values({ taskId: context.setup.taskId, projectId: context.setup.project.id, hostId: "manual-test-open-host", trigger: "tasks_completed", actorId: context.ownerId, agent: "claude", model: "opus", effort: "high", state, content: state === "ready" ? `Guide ${createdAt.toISOString()}` : null, prepareSteps: prepare, createdAt }).returning();
  return row!;
}
