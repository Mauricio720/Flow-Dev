import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { access, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { eq } from "drizzle-orm";
import { taskArtifactVersions, taskArtifacts, taskPlanningDecisions, taskQaImages, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { DrizzleQaImageDao } from "../src/infra/database/dao/review/drizzleQaImageDao";
import { QaImageController } from "../src/controllers/qaImageController";
import { qaCycleWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const mocks = vi.hoisted(() => ({ session: null as { user: { id: string }; session: { id: string } } | null, controller: null as QaImageController | null }));
vi.mock("@/lib/auth/auth", () => ({ auth: { api: { getSession: vi.fn(async () => mocks.session) } } }));
vi.mock("@flow-dev/api/server", () => ({ createProductionQaImageController: () => mocks.controller }));

import { GET } from "../../../apps/web/src/app/api/qa-images/[imageId]/route";

const KNOWN_IMAGE = "00000000-0000-4000-8000-000000000001";
const FAILED_IMAGE = "00000000-0000-4000-8000-000000000002";
let world: Awaited<ReturnType<typeof qaCycleWorld>>;
let cycleId = "";
let checkout = "";
let imageDao: DrizzleQaImageDao;

beforeAll(async () => {
  world = await qaCycleWorld();
  const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: world.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/login", partial: false, basis: "tasks", criteriaId: null, kind: "qa" });
  cycleId = cycle.id;
  await world.setup.database.update(taskReviewCycles).set({ state: "approved" }).where(eq(taskReviewCycles.id, cycle.id));
  checkout = await mkdtemp(join(tmpdir(), "qa-image-checkout-"));
  const [decision] = await world.setup.database.select({ id: taskPlanningDecisions.id }).from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, world.setup.taskId));
  const [session] = await world.setup.database.insert(taskTerminalSessions).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, userId: world.setup.ownerId, planningDecisionId: decision!.id, route: "direct_execution", requestKey: crypto.randomUUID(), checkoutPath: checkout, dirty: false, status: "ended", purpose: "qa", reviewCycleId: cycle.id }).returning();
  const reportPath = "docs/qa/reports/route-test.md";
  const [artifact] = await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: reportPath, latestVersion: 1 }).returning();
  const [version] = await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, skill: "qa-execution", sessionId: session!.id, content: "# relatório persistido", sha256: "report-hash", byteSize: 23, trigger: "stop" }).returning();
  const [round] = await world.setup.database.insert(taskReviewRounds).values({ cycleId: cycle.id, number: 1, reviewSessionId: session!.id, reportPath, reportVersionId: version!.id }).returning();
  await world.setup.database.update(taskReviewCycles).set({ reviewSessionId: session!.id }).where(eq(taskReviewCycles.id, cycle.id));
  await world.setup.database.insert(taskQaImages).values([
    { id: KNOWN_IMAGE, roundId: round!.id, taskId: world.setup.taskId, projectId: world.setup.project.id, sourcePath: "docs/qa/evidence/ok.png", failure: null, contentType: "image/png", byteSize: 4, sha256: "hash", content: new Uint8Array([1, 2, 3, 4]) },
    { id: FAILED_IMAGE, roundId: round!.id, taskId: world.setup.taskId, projectId: world.setup.project.id, sourcePath: "docs/qa/evidence/missing.png", failure: "not_found", contentType: null, byteSize: null, sha256: null, content: null },
  ]);
  const reportFile = join(checkout, reportPath);
  const imageFile = join(checkout, "docs/qa/evidence/ok.png");
  await mkdir(dirname(reportFile), { recursive: true });
  await mkdir(dirname(imageFile), { recursive: true });
  await writeFile(reportFile, "# relatório persistido");
  await writeFile(imageFile, new Uint8Array([1, 2, 3, 4]));
  await rm(checkout, { recursive: true, force: true });
  await expect(access(checkout)).rejects.toMatchObject({ code: "ENOENT" });
  imageDao = new DrizzleQaImageDao(world.setup.database);
  mocks.controller = new QaImageController(imageDao, world.setup.repositoryAccess);
  await world.setup.authorize(world.setup.readerId);
});

afterAll(async () => { mocks.controller = null; await rm(checkout, { recursive: true, force: true }); await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("GET /api/qa-images/:imageId", () => {
  it("V-08a returns 401 without a session and never serves a known image", async () => {
    mocks.session = null;
    const response = await GET(request(), { params: Promise.resolve({ imageId: KNOWN_IMAGE }) });
    expect([response.status, response.headers.get("cache-control"), await response.arrayBuffer()]).toEqual([401, "no-store", new ArrayBuffer(0)]);
  });

  it("V-08b returns the same 404 for denied access, unknown ids, and failed captures", async () => {
    const readContent = vi.spyOn(imageDao, "readContent");
    mocks.session = { user: { id: crypto.randomUUID() }, session: { id: "session" } };
    const denied = await GET(request(), { params: Promise.resolve({ imageId: KNOWN_IMAGE }) });
    expect(readContent).not.toHaveBeenCalled();
    readContent.mockRestore();
    mocks.session.user.id = world.setup.readerId;
    const missing = await GET(request(), { params: Promise.resolve({ imageId: crypto.randomUUID() }) });
    const failed = await GET(request(), { params: Promise.resolve({ imageId: FAILED_IMAGE }) });
    expect([denied.status, missing.status, failed.status]).toEqual([404, 404, 404]);
    expect([await denied.arrayBuffer(), await missing.arrayBuffer(), await failed.arrayBuffer()]).toEqual([new ArrayBuffer(0), new ArrayBuffer(0), new ArrayBuffer(0)]);
  });

  it("V-08c serves stored bytes to a reader with locked content headers", async () => {
    mocks.session = { user: { id: world.setup.readerId }, session: { id: world.setup.sessionId } };
    const response = await GET(request(), { params: Promise.resolve({ imageId: KNOWN_IMAGE }) });
    expect([response.status, new Uint8Array(await response.arrayBuffer())]).toEqual([200, new Uint8Array([1, 2, 3, 4])]);
    expect(Object.fromEntries(["content-type", "cache-control", "x-content-type-options", "content-security-policy"].map((name) => [name, response.headers.get(name)]))).toEqual({ "content-type": "image/png", "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" });
  });

  it("V-08d serves the captured report and image after their checkout is removed", async () => {
    mocks.session = { user: { id: world.setup.readerId }, session: { id: world.setup.sessionId } };
    const content = await world.callerFor(world.setup.readerId).qa.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId, round: 1 });
    const image = await GET(request(), { params: Promise.resolve({ imageId: KNOWN_IMAGE }) });
    expect(content).toMatchObject({ report: { markdown: "# relatório persistido" }, images: [{ imageId: FAILED_IMAGE, failure: "not_found" }, { imageId: KNOWN_IMAGE, failure: null }] });
    expect([image.status, new Uint8Array(await image.arrayBuffer())]).toEqual([200, new Uint8Array([1, 2, 3, 4])]);
  });
});

function request() { return new Request("https://flow.test/api/qa-images/image"); }
