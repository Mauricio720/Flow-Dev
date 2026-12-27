import { and, eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DrizzleArtifactCaptureDao } from "../src/infra/database/dao/artifacts/drizzleArtifactCaptureDao";
import { DrizzleWorkDocumentDao } from "../src/infra/database/dao/work-documents/drizzleWorkDocumentDao";
import { taskArtifacts, taskArtifactVersions, taskExecutionReviewRounds, taskReviewCycles, taskReviewRounds } from "../src/infra/database/schema";
import { FsCheckoutFileReader } from "../src/infra/terminal/fsCheckoutFileReader";
import { ArtifactCaptureService } from "../src/application/services/terminal/artifactCaptureService";
import { ConsoleTerminalLog } from "../src/application/services/terminal/terminalLaunchLog";
import { createWorkDocumentCapture } from "../src/application/services/work-documents/workDocumentCapture";
import { WorkDocumentRequester } from "../src/application/services/work-documents/workDocumentRequester";
import { workDocumentRef } from "../src/schemas/workDocument";
import { editWithSkill, versionsByPath, writeFileIn } from "./artifact-capture-support";
import { REPORT_PATH } from "./execution-review-support";
import { APPROVED_REPORT, BLOCK, PENDING_REPORT, roundOneFixed } from "./execution-review-step-support";
import { REGRESSION_ONE, REGRESSION_TWO, regressionRounds } from "./work-document-regression-support";
import { closeTaskFixture } from "./task-api-support";
import { hook, openedSession } from "./terminal-event-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { CRITERIA_PATH, sourceTextsOf } from "./work-document-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

type Database = Parameters<typeof sourceTextsOf>[0]["database"];
type Opened = Awaited<ReturnType<typeof openedSession>>;

const textsOf = async (database: Database, prefix: string) => (await sourceTextsOf({ database })).filter(({ ref }) => ref.startsWith(prefix));

function failRequests() {
  vi.spyOn(process.stderr, "write").mockReturnValue(true);
  vi.spyOn(WorkDocumentRequester.prototype as never, "enqueue").mockRejectedValue(new Error("fila fora") as never);
}

async function writeCriteria(world: Opened, content: string) {
  await writeFileIn(world.clone, CRITERIA_PATH, content);
  await editWithSkill({ send: world.send, clone: world.clone, skill: "direct-executor", path: CRITERIA_PATH });
  const { captureTrigger } = (await world.send(hook("Stop")))!;
  await world.controller.capture(world.sessionId, captureTrigger!);
}

async function twoExecutionRounds() {
  const { world, reviewerId } = await roundOneFixed();
  await world.step.run();
  await world.deliver(reviewerId);
  await world.finishTurn(reviewerId);
  world.files.set(REPORT_PATH, APPROVED_REPORT);
  await world.answer(reviewerId, BLOCK);
  await world.step.run();
  return world;
}

async function reportRefs(database: Database, taskId: string) {
  const versions = await database.select({ id: taskArtifactVersions.id }).from(taskArtifactVersions).innerJoin(taskArtifacts, eq(taskArtifacts.id, taskArtifactVersions.artifactId)).where(and(eq(taskArtifacts.taskId, taskId), eq(taskArtifacts.relativePath, REPORT_PATH))).orderBy(taskArtifactVersions.version);
  return versions.map(({ id }) => workDocumentRef({ kind: "report", taskId, id }));
}

describe("documents of the direct execution", () => {
  it("CA-19 keeps only the newest criteria version in the queue", async () => {
    const world = await openedSession();
    await writeCriteria(world, "# Critérios 1\n");
    await writeCriteria(world, "# Critérios ajustados\n");
    const requests = await textsOf(world.setup.database, `criteria:${world.setup.taskId}:`);
    expect(requests.map(({ state, text }) => [state, text])).toEqual([["cancelled", "# Critérios 1\n"], ["queued", "# Critérios ajustados\n"]]);
  });

  it("CA-18 CA-19 asks for the report of each execution review round, with its own version", async () => {
    const world = await twoExecutionRounds();
    const { database, taskId } = world.setup;
    const rounds = await database.select().from(taskExecutionReviewRounds).orderBy(taskExecutionReviewRounds.round);
    expect(rounds.map(({ verdict }) => verdict)).toEqual(["pending", "approved"]);
    const refs = await reportRefs(database, taskId);
    expect(await textsOf(database, "report:")).toEqual([{ state: "queued", ref: refs[0], text: PENDING_REPORT }, { state: "queued", ref: refs[1], text: APPROVED_REPORT }]);
  });

  it("CA-18 CA-19 asks for the report of each Regression round, approved or not", async () => {
    const world = await regressionRounds();
    const rounds = await world.setup.database.select().from(taskReviewRounds).orderBy(taskReviewRounds.number);
    expect(rounds.map(({ verdict }) => verdict)).toEqual(["caveats", "approved"]);
    const refs = rounds.map(({ reportVersionId }) => workDocumentRef({ kind: "report", taskId: world.setup.taskId, id: reportVersionId! }));
    expect(await textsOf(world.setup.database, "report:")).toEqual([{ state: "queued", ref: refs[0], text: REGRESSION_ONE }, { state: "queued", ref: refs[1], text: REGRESSION_TWO }]);
  });

  it("CA-21 captures the criteria even when the request fails", async () => {
    const world = await openedSession();
    const { database } = world.setup;
    const log = vi.fn();
    const requester = new WorkDocumentRequester({ reader: { read: async () => { throw new Error("banco fora"); } }, dao: { enqueueMissingText: vi.fn() }, hostId: "host", log });
    const documents = createWorkDocumentCapture({ works: new DrizzleWorkDocumentDao(database), requester, log });
    const capture = new ArtifactCaptureService({ dao: new DrizzleArtifactCaptureDao(database), reader: new FsCheckoutFileReader(), log: new ConsoleTerminalLog(), documents });
    await writeFileIn(world.clone, CRITERIA_PATH, "# Critérios\n");
    await editWithSkill({ send: world.send, clone: world.clone, skill: "direct-executor", path: CRITERIA_PATH });
    expect(await capture.capture({ sessionId: world.sessionId, trigger: "stop" })).toMatchObject({ created: 1, failures: 0 });
    expect((await versionsByPath(world))[CRITERIA_PATH]).toMatchObject([{ content: "# Critérios\n" }]);
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ event: "work_document_request_failed", kind: "criteria" }));
  });

  it("CA-21 records the execution review and the Regression rounds even when the request fails", async () => {
    failRequests();
    const review = await twoExecutionRounds();
    expect(await review.reviewRow()).toMatchObject({ state: "approved", round: 2 });
    expect(await textsOf(review.setup.database, "report:")).toEqual([]);
    await closeTaskFixture();
    const regression = await regressionRounds();
    expect((await regression.setup.database.select().from(taskReviewCycles))[0]).toMatchObject({ state: "approved", round: 2 });
  });
});
