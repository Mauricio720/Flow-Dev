import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArtifactCaptureService } from "../src/application/services/terminal/artifactCaptureService";
import { ConsoleTerminalLog } from "../src/application/services/terminal/terminalLaunchLog";
import { manifestWith } from "../src/application/services/tasks-set/manifestFixture";
import { createWorkDocumentCapture } from "../src/application/services/work-documents/workDocumentCapture";
import { WorkDocumentRequester } from "../src/application/services/work-documents/workDocumentRequester";
import { WORK_DOCUMENT_SOURCE } from "../src/schemas/workDocument";
import { DrizzleArtifactCaptureDao } from "../src/infra/database/dao/artifacts/drizzleArtifactCaptureDao";
import { DrizzleWorkDocumentDao } from "../src/infra/database/dao/work-documents/drizzleWorkDocumentDao";
import { comprehensionRequests, taskTerminalSessions } from "../src/infra/database/schema";
import { FsCheckoutFileReader } from "../src/infra/terminal/fsCheckoutFileReader";
import { editWithSkill, versionsByPath, writeFileIn } from "./artifact-capture-support";
import { closeTaskFixture } from "./task-api-support";
import { hook, openedSession } from "./terminal-event-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { FOLDER, sourceTextsOf, SPEC_PATH } from "./work-document-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

type Opened = Awaited<ReturnType<typeof openedSession>>;
type Edit = { skill: string; files: Record<string, string> };

const textsOf = (world: Opened) => sourceTextsOf({ database: world.setup.database });

async function turn(world: Opened, { skill, files }: Edit) {
  for (const [path, content] of Object.entries(files)) {
    await writeFileIn(world.clone, path, content);
    await editWithSkill({ send: world.send, clone: world.clone, skill, path });
  }
  const { captureTrigger } = (await world.send(hook("Stop")))!;
  await world.controller.capture(world.sessionId, captureTrigger!);
}

const writeSpec = (world: Opened, content: string) => turn(world, { skill: "spec-writer", files: { [SPEC_PATH]: content } });
const taskFiles = (body: string) => ({ [`${FOLDER}/_tasks.md`]: manifestWith({ ids: ["task_01"] }), [`${FOLDER}/task_01.md`]: body });

describe("automatic request after a capture", () => {
  it("CA-04 keeps only the newest spec version in the queue", async () => {
    const world = await openedSession();
    await writeSpec(world, "# Versão 1\n");
    await writeSpec(world, "# Versão 2\n");
    const requests = await textsOf(world);
    expect(requests.map(({ state, text }) => [state, text])).toEqual([["cancelled", "# Versão 1\n"], ["queued", "# Versão 2\n"]]);
    const rows = await world.setup.database.select().from(comprehensionRequests);
    expect(rows.every((row) => row.sourceType === WORK_DOCUMENT_SOURCE && row.requestedBy === null)).toBe(true);
  });

  it("CA-04 lets a request that is already running finish", async () => {
    const world = await openedSession();
    await writeSpec(world, "# Versão 1\n");
    await world.setup.database.update(comprehensionRequests).set({ state: "running", attempts: 1, leaseUntil: new Date(Date.now() + 60_000) });
    await writeSpec(world, "# Versão 2\n");
    expect((await textsOf(world)).map(({ state }) => state)).toEqual(["running", "queued"]);
  });

  it("CA-05 asks one experience for the generated set, one for each task and none for the plan run", async () => {
    const world = await openedSession();
    await turn(world, { skill: "spec-to-tasks", files: taskFiles("# Tarefa\n\n- [ ] Passo\n") });
    const generated = await textsOf(world);
    expect(generated.map(({ ref }) => ref)).toEqual([`tasks:${world.setup.taskId}`, expect.stringMatching(new RegExp(`^task:${world.setup.taskId}:`))]);
    await world.setup.database.update(taskTerminalSessions).set({ activeSkill: null }).where(eq(taskTerminalSessions.id, world.sessionId));
    await turn(world, { skill: "direct-executor", files: { [`${FOLDER}/task_01.md`]: "# Tarefa\n\n- [x] Passo\n" } });
    expect((await versionsByPath(world))[`${FOLDER}/task_01.md`]).toHaveLength(2);
    expect(await textsOf(world)).toEqual(generated);
    await turn(world, { skill: "spec-to-tasks", files: taskFiles("# Tarefa refeita\n") });
    expect((await textsOf(world)).map(({ state }) => state)).toEqual(["cancelled", "cancelled", "queued", "queued"]);
  });

  it("CA-05 waits for a readable set", async () => {
    const world = await openedSession();
    await turn(world, { skill: "spec-to-tasks", files: { [`${FOLDER}/_tasks.md`]: "# Sem grafo\n" } });
    expect(await textsOf(world)).toEqual([]);
  });

  it("CA-08 keeps the captured version when the request fails", async () => {
    const world = await openedSession();
    const { database } = world.setup;
    const log = vi.fn();
    const reader = { read: async () => { throw new Error("banco fora"); } };
    const requester = new WorkDocumentRequester({ reader, dao: { enqueueMissingText: vi.fn() }, hostId: "host", log });
    const documents = createWorkDocumentCapture({ works: new DrizzleWorkDocumentDao(database), requester, log });
    const capture = new ArtifactCaptureService({ dao: new DrizzleArtifactCaptureDao(database), reader: new FsCheckoutFileReader(), log: new ConsoleTerminalLog(), documents });
    await writeFileIn(world.clone, SPEC_PATH, "# Login\n");
    await editWithSkill({ send: world.send, clone: world.clone, skill: "spec-writer", path: SPEC_PATH });
    expect(await capture.capture({ sessionId: world.sessionId, trigger: "stop" })).toEqual({ files: 1, created: 1, failures: 0 });
    expect((await versionsByPath(world))[SPEC_PATH]).toMatchObject([{ version: 1, content: "# Login\n" }]);
    expect(log).toHaveBeenCalledExactlyOnceWith({ event: "work_document_request_failed", kind: "spec", taskId: world.setup.taskId, error: "Error" });
  });
});
