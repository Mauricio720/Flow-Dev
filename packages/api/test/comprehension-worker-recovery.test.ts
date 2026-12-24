import { eq } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { comprehensionRequests } from "../src/infra/database/schema";
import { DrizzleComprehensionWorkerDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionWorkerDao";
import { closeComprehensionWorld, experienceContent, type ComprehensionWorld } from "./comprehension-service-support";
import { cleanAgentHomes, requestedWorld, script, textWorker } from "./comprehension-worker-support";

afterEach(async () => { await closeComprehensionWorld(); await cleanAgentHomes(); });

const MINUTE_MS = 60_000;
const stored = async (world: ComprehensionWorld, id: string) => (await world.database.select().from(comprehensionRequests).where(eq(comprehensionRequests.id, id)))[0]!;

async function abortedRun(world: ComprehensionWorld, home: string, now: () => Date) {
  const pidFile = join(home, `pid-${now().getTime()}.json`);
  await script(home, { claude: { mode: "sleep", ms: 30_000, pidFile } });
  const shutdown = new AbortController();
  const running = textWorker(world, home, { now }).tick(shutdown.signal);
  await expect.poll(() => readFile(pidFile, "utf8").catch(() => ""), { timeout: 5000 }).toContain("pid");
  shutdown.abort();
  await running;
}

describe("ComprehensionTextWorker recovery", () => {
  it("V-05e keeps a lease until ten minutes after expiry, then abandons it", async () => {
    const { world, request } = await requestedWorld();
    let time = Date.now();
    const dao = new DrizzleComprehensionWorkerDao(world.database, () => new Date(time));
    expect((await dao.claim({ hostId: "notebook:ana", kind: "text" }))?.requestId).toBe(request.id);
    time += 11 * MINUTE_MS - 1;
    expect(await dao.sweep()).toBe(0);
    expect((await stored(world, request.id)).state).toBe("running");
    time += 1;
    expect(await dao.sweep()).toBe(1);
    expect(await stored(world, request.id)).toMatchObject({ state: "failed", reason: "interrupted" });
  });

  it("V-05v runs a failing CLI twice before failing, and recovers when only the first run fails", async () => {
    const { world, home, request } = await requestedWorld({ claude: { mode: "fail" } });
    const worker = textWorker(world, home);
    await worker.tick();
    expect(await stored(world, request.id)).toMatchObject({ state: "queued", attempts: 1 });
    await worker.tick();
    expect(await stored(world, request.id)).toMatchObject({ state: "failed", reason: "provider_failed", attempts: 2 });
    const next = await world.service.generate(world.ana, world.input);
    await worker.tick();
    await script(home, { claude: { mode: "answer", value: experienceContent() } });
    await worker.tick();
    expect(await stored(world, next.id)).toMatchObject({ state: "ready", attempts: 2 });
  });

  it("V-05w leaves an interrupted request running and resumes it once on the same machine", async () => {
    const { world, home, request } = await requestedWorld();
    let time = Date.now();
    const now = () => new Date(time);
    await abortedRun(world, home, now);
    expect(await stored(world, request.id)).toMatchObject({ state: "running", attempts: 1, reason: null });
    expect(await textWorker(world, home, { now }).tick()).toBe(false);
    time += 2 * MINUTE_MS;
    expect(await textWorker(world, home, { now, hostId: "casa:ana" }).tick()).toBe(false);
    expect((await stored(world, request.id)).state).toBe("running");
    await script(home, { claude: { mode: "answer", value: experienceContent() } });
    expect(await textWorker(world, home, { now }).tick()).toBe(true);
    expect(await stored(world, request.id)).toMatchObject({ state: "ready", attempts: 2 });
  });

  it("V-05w fails on the second interruption and after ten minutes without being resumed", async () => {
    const { world, home, request } = await requestedWorld();
    let time = Date.now();
    const now = () => new Date(time);
    await abortedRun(world, home, now);
    time += 2 * MINUTE_MS;
    await abortedRun(world, home, now);
    time += 2 * MINUTE_MS;
    expect(await textWorker(world, home, { now }).tick()).toBe(false);
    expect(await stored(world, request.id)).toMatchObject({ state: "failed", reason: "interrupted" });
    const abandoned = await world.service.generate(world.ana, world.input);
    await abortedRun(world, home, now);
    time += 12 * MINUTE_MS;
    await textWorker(world, home, { now, hostId: "casa:ana" }).tick();
    expect(await stored(world, abandoned.id)).toMatchObject({ state: "failed", reason: "interrupted", attempts: 1 });
    expect((await world.service.generate(world.ana, world.input)).id).not.toBe(abandoned.id);
  });

  it("V-05x kills a run past the time limit and does not repeat it", async () => {
    const { world, home, request } = await requestedWorld();
    const pidFile = join(home, "pid.json");
    await script(home, { claude: { mode: "sleep", ms: 30_000, pidFile } });
    const worker = textWorker(world, home, { timeoutMs: 1500 });
    await worker.tick();
    const { pid } = JSON.parse(await readFile(pidFile, "utf8")) as { pid: number };
    expect(() => process.kill(pid, 0)).toThrow();
    expect(await stored(world, request.id)).toMatchObject({ state: "failed", reason: "timeout", attempts: 1 });
    expect(await worker.tick()).toBe(false);
  });
});
