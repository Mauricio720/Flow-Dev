import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { eq } from "drizzle-orm";
import { taskArtifactVersions, taskArtifacts, taskQaImages, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import type { ReviewCycleRecord } from "../src/application/database/dao/reviewCycleDao";
import { QaImageCapture } from "../src/application/services/review/qaImageCapture";
import { QaRoundRecorder } from "../src/application/services/review/qaRoundRecorder";
import { DrizzleQaContentDao } from "../src/infra/database/dao/review/drizzleQaContentDao";
import { DrizzleQaImageDao } from "../src/infra/database/dao/review/drizzleQaImageDao";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { FsCheckoutFileReader } from "../src/infra/terminal/fsCheckoutFileReader";
import { world, sessionValues } from "./terminal-tracking-support";
import { temporaryFolder } from "./terminal-support";

const REGISTERED_AT = new Date("2026-12-09T12:00:00.000Z");
const REPORT_PATH = "docs/qa/reports/round.md";
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);

type BugVersion = { id: string; content: string; capturedAt: Date };
type RecorderInput = { report: string; bugVersions?: BugVersion[]; files?: string[]; at?: Date };

async function saveVersion(database: Awaited<ReturnType<typeof world>>["setup"]["database"], taskId: string, projectId: string, path: string, input: { content: string; capturedAt?: Date }, version: number) {
  const [existing] = await database.select().from(taskArtifacts).where(eq(taskArtifacts.relativePath, path)).limit(1);
  const [artifact] = existing ? [existing] : await database.insert(taskArtifacts).values({ taskId, projectId, relativePath: path }).returning();
  const content = input.content;
  return database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version, skill: "qa-report", content, sha256: createHash("sha256").update(content).digest("hex"), byteSize: Buffer.byteLength(content), trigger: "stop", capturedAt: input.capturedAt ?? REGISTERED_AT }).returning();
}

async function put(checkoutPath: string, path: string) {
  const target = join(checkoutPath, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, PNG);
}

export async function recordQaImages(input: RecorderInput) {
  const { setup, decisionId } = await world();
  const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId)).returning();
  const [cycle] = await setup.database.insert(taskReviewCycles).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "qa-images-host", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", reviewSessionId: session!.id, tasksFolder: "docs/specs/qa", partial: false, kind: "qa" }).returning();
  const [round] = await setup.database.insert(taskReviewRounds).values({ cycleId: cycle!.id, number: 1, reviewSessionId: session!.id }).returning();
  const [reportVersion] = await saveVersion(setup.database, setup.taskId, setup.project.id, REPORT_PATH, { content: input.report }, 1);
  for (const [index, bug] of (input.bugVersions ?? []).entries()) await saveVersion(setup.database, setup.taskId, setup.project.id, `docs/qa/bugs/${bug.id}.md`, bug, index + 1);
  const checkoutPath = await temporaryFolder("qa-round-images-");
  for (const path of input.files ?? []) await put(checkoutPath, path);
  const logEntries: { event: string; fields?: Record<string, string | number | boolean | null> }[] = [];
  const log = { info: (event: string, fields?: Record<string, string | number | boolean | null>) => logEntries.push({ event, fields }), error: () => undefined };
  const images = new QaImageCapture({ files: new FsCheckoutFileReader(), images: new DrizzleQaImageDao(setup.database) });
  const recorder = new QaRoundRecorder({ cycles: new DrizzleReviewCycleWorkerDao(setup.database), bugs: new DrizzleQaContentDao(setup.database), images, log });
  await recorder.record({ cycle: cycle as unknown as ReviewCycleRecord, sessionId: session!.id, checkoutPath, reportPath: REPORT_PATH, reportVersionId: reportVersion!.id, verdict: "rejected", at: input.at ?? REGISTERED_AT });
  return { setup, roundId: round!.id, images: await setup.database.select().from(taskQaImages), logEntries };
}
