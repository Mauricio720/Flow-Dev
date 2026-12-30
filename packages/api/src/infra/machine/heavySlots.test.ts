import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { heavySlotDirectory, releaseSlot, waitForSlot, type SlotPool } from "./heavySlots";

const RUNNER = fileURLToPath(new URL("../../../resources/heavy-command/run.mjs", import.meta.url));
let root: string;
let pool: SlotPool;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "heavy-slots-"));
  pool = { directory: join(root, "slots"), limit: 1 };
});
afterEach(() => rm(root, { recursive: true, force: true }));

const take = (token: string, extra = {}) => waitForSlot({ pool, token, pollMs: 5, maxWaitMs: 0, ...extra });

describe("heavy slots", () => {
  it("makes the second command wait until the first releases its slot", async () => {
    const onWait = vi.fn();
    expect(await take("a")).toBe("taken");
    const second = take("b", { maxWaitMs: 5_000, onWait });
    await vi.waitFor(() => expect(onWait).toHaveBeenCalledOnce());
    await releaseSlot(pool, "a");
    expect(await second).toBe("taken");
    expect(await take("c")).toBe("gave_up");
  });

  it("never hands out more slots than the limit under simultaneous requests", async () => {
    pool = { ...pool, limit: 2 };
    const outcomes = await Promise.all(["a", "b", "c", "d", "e"].map((token) => take(token)));
    expect(outcomes.filter((outcome) => outcome === "taken")).toHaveLength(2);
    expect(await readdir(pool.directory)).toHaveLength(2);
  });

  it("ignores a release from who does not hold the slot and stops waiting when aborted", async () => {
    await take("a");
    await releaseSlot(pool, "b");
    expect(await take("c", { maxWaitMs: 5_000, signal: AbortSignal.timeout(20) })).toBe("aborted");
  });

  it("recovers the slot of a process that died and of one from before the last boot", async () => {
    await take("a");
    const slot = join(pool.directory, "slot-0.json");
    const dead = spawnSync(process.execPath, ["-e", ""]).pid;
    await writeFile(slot, JSON.stringify({ pid: dead, token: "dead", takenAt: Date.now() }));
    expect(await take("b")).toBe("taken");
    await writeFile(slot, JSON.stringify({ pid: process.pid, token: "old", takenAt: 0 }));
    expect(await take("c")).toBe("taken");
  });
});

describe("heavy command runner", () => {
  const start = (...command: string[]) => spawn(process.execPath, [RUNNER, "--", ...command], { env: { ...process.env, TMPDIR: root, FLOW_DEV_HEAVY_COMMANDS: "1" } });

  it("waits for its turn, then returns the output and the exit code of the command", async () => {
    vi.stubEnv("TMPDIR", root);
    const shared = { directory: heavySlotDirectory(), limit: 1 };
    vi.unstubAllEnvs();
    expect(await waitForSlot({ pool: shared, token: "other" })).toBe("taken");
    const child = start(process.execPath, "-e", "console.log('rodou'); process.exit(3)");
    const output = { out: "", err: "" };
    child.stdout.on("data", (data) => { output.out += data; });
    child.stderr.on("data", (data) => { output.err += data; });
    await vi.waitFor(() => expect(output.err).toContain("Esperando a vez"), { timeout: 4_000 });
    expect(output.out).toBe("");
    await releaseSlot(shared, "other");
    const [code] = await once(child, "close");
    expect([code, output.out]).toEqual([3, "rodou\n"]);
    expect(await readdir(shared.directory)).toEqual([]);
  });
});
