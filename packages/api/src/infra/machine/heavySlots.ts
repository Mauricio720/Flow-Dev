import { randomUUID } from "node:crypto";
import { link, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { tmpdir, uptime, userInfo } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

export type SlotPool = { directory: string; limit: number };
export type SlotWait = { pool: SlotPool; token: string; signal?: AbortSignal; maxWaitMs?: number; pollMs?: number; onWait?: () => void };
export type SlotOutcome = "taken" | "gave_up" | "aborted";
type SlotRecord = { pid: number; token: string; takenAt: number };

const DIRECTORY_PREFIX = "flow-dev-heavy-commands-";
const PRIVATE_DIRECTORY_MODE = 0o700;
const DEFAULT_POLL_MS = 1_000;
const DEFAULT_MAX_WAIT_MS = 30 * 60_000;
const MS_PER_SECOND = 1_000;
const ALREADY_EXISTS = "EEXIST";
const NO_PERMISSION = "EPERM";

export function heavySlotDirectory() {
  return join(tmpdir(), `${DIRECTORY_PREFIX}${userInfo().uid}`);
}

export async function waitForSlot(wait: SlotWait): Promise<SlotOutcome> {
  const deadline = Date.now() + (wait.maxWaitMs ?? DEFAULT_MAX_WAIT_MS);
  let announced = false;
  while (!wait.signal?.aborted) {
    if (await takeSlot(wait.pool, wait.token)) return "taken";
    if (Date.now() >= deadline) return "gave_up";
    if (!announced) wait.onWait?.();
    announced = true;
    await sleep(wait.pollMs ?? DEFAULT_POLL_MS, undefined, { signal: wait.signal }).catch(() => undefined);
  }
  return "aborted";
}

export async function releaseSlot(pool: SlotPool, token: string) {
  for (const path of slotPaths(pool)) if ((await readSlot(path))?.token === token) await remove(path);
}

async function takeSlot(pool: SlotPool, token: string) {
  await mkdir(pool.directory, { recursive: true, mode: PRIVATE_DIRECTORY_MODE });
  for (const path of slotPaths(pool)) {
    const current = await readSlot(path);
    if (current && !abandoned(current)) continue;
    if (current) await remove(path);
    if (await createSlot(path, { pid: process.pid, token, takenAt: Date.now() })) return true;
  }
  return false;
}

async function createSlot(path: string, record: SlotRecord) {
  const draft = `${path}.${randomUUID()}`;
  await writeFile(draft, JSON.stringify(record));
  try {
    await link(draft, path);
    return true;
  } catch (error) {
    if (codeOf(error) === ALREADY_EXISTS) return false;
    throw error;
  } finally {
    await remove(draft);
  }
}

async function readSlot(path: string): Promise<SlotRecord | null> {
  return readFile(path, "utf8").then((content) => JSON.parse(content) as SlotRecord, () => null);
}

function abandoned({ pid, takenAt }: SlotRecord) {
  const bootedAt = Date.now() - uptime() * MS_PER_SECOND;
  if (takenAt < bootedAt) return true;
  try {
    process.kill(pid, 0);
    return false;
  } catch (error) {
    return codeOf(error) !== NO_PERMISSION;
  }
}

function slotPaths({ directory, limit }: SlotPool) {
  return Array.from({ length: limit }, (_, index) => join(directory, `slot-${index}.json`));
}

function remove(path: string) {
  return unlink(path).catch(() => undefined);
}

function codeOf(error: unknown) {
  return (error as NodeJS.ErrnoException).code;
}
