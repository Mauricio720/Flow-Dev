import { afterEach, describe, expect, it } from "vitest";
import "./qa-round-recorder-capture.test";
import { eq } from "drizzle-orm";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { taskQaImages, taskReviewCycles, taskReviewRounds } from "../src/infra/database/schema";
import type { Database } from "../src/infra/database/client";
import { DrizzleQaImageDao } from "../src/infra/database/dao/review/drizzleQaImageDao";
import { QaImageCapture } from "../src/application/services/review/qaImageCapture";
import { FsCheckoutFileReader } from "../src/infra/terminal/fsCheckoutFileReader";
import { closeTaskFixture } from "./task-api-support";
import { world } from "./terminal-tracking-support";
import { cleanupTerminalFolders, temporaryFolder } from "./terminal-support";
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });
const signatures = [
  { extension: "txt", type: "image/png", bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]) },
  { extension: "bin", type: "image/jpeg", bytes: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1]) },
  { extension: "png", type: "image/gif", bytes: Buffer.from("GIF89a01") },
  { extension: "jpg", type: "image/webp", bytes: Buffer.from("RIFF0000WEBPdata") },
];
async function setupCapture() {
  const context = await world();
  const { setup } = context;
  const cycle = await setup.database.insert(taskReviewCycles).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/qa", partial: false, kind: "qa" }).returning();
  const round = await setup.database.insert(taskReviewRounds).values({ cycleId: cycle[0]!.id, number: 1 }).returning();
  const checkoutPath = await temporaryFolder("qa-images-");
  const dao = new DrizzleQaImageDao(setup.database);
  const capture = new QaImageCapture({ files: new FsCheckoutFileReader(), images: dao });
  const input = { roundId: round[0]!.id, taskId: setup.taskId, projectId: setup.project.id, checkoutPath, reportPath: "docs/qa/reports/result.md", markdown: "" };
  return { setup, cycleId: cycle[0]!.id, input, capture, checkoutPath };
}
const put = async (root: string, path: string, content: Uint8Array) => { await mkdir(dirname(join(root, path)), { recursive: true }); await writeFile(join(root, path), content); };
describe("QaImageCapture with Postgres and checkout filesystem", () => {
  it("V-07g identifies four formats by signature and persists bytes and hashes despite extensions", async () => {
    const { setup, input, capture, checkoutPath } = await setupCapture();
    for (const [index, image] of signatures.entries()) await put(checkoutPath, `docs/qa/reports/image-${index}.${image.extension}`, image.bytes);
    const markdown = signatures.map((image, index) => `![${index}](image-${index}.${image.extension})`).join(" ");
    const result = await capture.capture({ ...input, markdown });
    const rows = await setup.database.select().from(taskQaImages).where(eq(taskQaImages.roundId, input.roundId));
    expect(rows.map((row) => row.contentType)).toEqual(signatures.map((image) => image.type));
    expect(rows.map((row) => row.content)).toEqual(signatures.map((image) => new Uint8Array(image.bytes)));
    expect(rows.every((row) => row.byteSize === row.content!.length && /^[a-f0-9]{64}$/.test(row.sha256!))).toBe(true);
    expect(result.images.map((image) => image.imageId)).toHaveLength(4);
});
  it("V-07h stores unique failures for missing, outside, oversized and excess references", async () => {
    const { setup, input, capture, checkoutPath } = await setupCapture();
    await put(checkoutPath, "docs/qa/reports/large.png", Buffer.alloc(5_242_881));
    const missing = Array.from({ length: 42 }, (_item, index) => `![m${index}](missing-${index}.png)`);
    const markdown = ["![missing](missing.png)", "![duplicate](./missing.png)", "![outside](../../../../outside.png)", "![large](large.png)", ...missing].join(" ");
    const result = await capture.capture({ ...input, markdown });
    const rows = await setup.database.select().from(taskQaImages).where(eq(taskQaImages.roundId, input.roundId));
    expect(rows).toHaveLength(45);
    expect(new Set(rows.map((row) => row.sourcePath)).size).toBe(45);
    expect(rows.filter((row) => row.failure === "outside")).toHaveLength(1);
    expect(rows.filter((row) => row.failure === "too_large")).toHaveLength(1);
    expect(rows.filter((row) => row.failure === "not_found")).toHaveLength(38);
    expect(rows.filter((row) => row.failure === "limit")).toHaveLength(5);
    expect(rows.every((row) => row.content === null)).toBe(true);
    expect(result.images).toHaveLength(45);
  });
  it("V-07i stores the same source once in each round", async () => {
    const { setup, cycleId, input, capture, checkoutPath } = await setupCapture();
    const png = signatures[0]!.bytes;
    await put(checkoutPath, "docs/qa/reports/image.png", png);
    await capture.capture({ ...input, markdown: "![one](image.png)" });
    const [second] = await setup.database.insert(taskReviewRounds).values({ cycleId, number: 2 }).returning();
    await capture.capture({ ...input, roundId: second!.id, markdown: "![two](image.png)" });
    const rows = await setup.database.select().from(taskQaImages).where(eq(taskQaImages.sourcePath, "docs/qa/reports/image.png"));
    expect(rows.map((row) => row.roundId)).toHaveLength(2);
    expect(new Set(rows.map((row) => row.sha256)).size).toBe(1);
  });
  it("V-07j commits the round when every cited image is unavailable", async () => {
    const { setup, cycleId, input, capture, checkoutPath } = await setupCapture();
    await put(checkoutPath, "docs/qa/reports/text.png", Buffer.from("not an image"));
    const result = await setup.database.transaction(async (tx) => {
      const [round] = await tx.insert(taskReviewRounds).values({ cycleId, number: 2 }).returning();
      const writer = new DrizzleQaImageDao(tx as unknown as Database);
      const images = await capture.capture({ ...input, roundId: round!.id, markdown: "![missing](missing.png) ![outside](../../../../outside.png) ![text](text.png)" }, writer);
      return { roundId: round!.id, images };
    });
    expect(result.images.images.map((image) => image.failure)).toEqual(["not_found", "outside", "not_image"]);
    expect(await setup.database.select().from(taskQaImages).where(eq(taskQaImages.roundId, result.roundId))).toHaveLength(3);
    expect(await setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.id, result.roundId))).toHaveLength(1);
  });
  it("V-07k rolls back image writes with the round on database failure and allows retry", async () => {
    const { setup, cycleId, input, capture, checkoutPath } = await setupCapture();
    const png = signatures[0]!.bytes;
    await put(checkoutPath, "docs/qa/reports/image.png", png);
    await expect(setup.database.transaction(async (tx) => {
      const [round] = await tx.insert(taskReviewRounds).values({ cycleId, number: 2 }).returning();
      const writer = new DrizzleQaImageDao(tx as unknown as Database);
      await capture.capture({ ...input, roundId: round!.id, markdown: "![image](image.png)" }, writer);
      await writer.insert([{ roundId: round!.id, taskId: input.taskId, projectId: input.projectId, sourcePath: "docs/qa/reports/image.png", failure: "not_found", contentType: null, byteSize: null, sha256: null, content: null }]);
    })).rejects.toThrow();
    expect(await setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, cycleId))).toHaveLength(1);
    expect(await setup.database.select().from(taskQaImages).where(eq(taskQaImages.roundId, input.roundId))).toHaveLength(0);
    const [retryRound] = await setup.database.insert(taskReviewRounds).values({ cycleId, number: 2 }).returning();
    await capture.capture({ ...input, roundId: retryRound!.id, markdown: "![image](image.png)" });
    expect(await setup.database.select().from(taskQaImages).where(eq(taskQaImages.roundId, retryRound!.id))).toHaveLength(1);
  }); });
