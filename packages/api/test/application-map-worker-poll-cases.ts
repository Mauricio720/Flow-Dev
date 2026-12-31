import { afterEach, describe, expect, it, vi } from "vitest";
import type { MapChatClaim } from "../src/application/database/dao/mapChatWorkerDao";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { applicationMapWorld } from "./application-map-support";
import { ANSWER, mapWorker, requestRows, sendRequest, type CliWorld } from "./application-map-cli-support";

const POLL_MS = 2_000;
const POOL_SIZE = 5;

async function until(done: () => boolean | Promise<boolean>) {
  while (!await done()) await new Promise((resolve) => setImmediate(resolve));
}

function recordPolls() {
  const polls: Promise<MapChatClaim | null>[] = [];
  const claim = DrizzleMapChatWorkerDao.prototype.claim;
  vi.spyOn(DrizzleMapChatWorkerDao.prototype, "claim").mockImplementation(function (this: DrizzleMapChatWorkerDao, hostId: string) {
    const poll = claim.call(this, hostId);
    polls.push(poll);
    return poll;
  });
  return polls;
}

const openPool = (world: CliWorld) => Promise.all(Array.from({ length: POOL_SIZE }, () => world.state.client`select pg_sleep(0.05)`));
const runner = { run: async () => ({ output: ANSWER.value, durationMs: 1, exitCode: 0 }) };

describe("application map worker polling", () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it("V-06h claims a request sent between two polls on the next one, 2 s later", async () => {
    const world = await applicationMapWorld();
    await openPool(world);
    const polls = recordPolls();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const stop = new AbortController();
    const work = mapWorker(world, runner).run(stop.signal);
    try {
      await until(() => vi.getTimerCount() > 0);
      await expect(polls[0]).resolves.toBeNull();
      const requestId = await sendRequest(world, "entre");
      await vi.advanceTimersByTimeAsync(POLL_MS - 1);
      expect(polls).toHaveLength(1);
      expect(await requestRows(world)).toMatchObject([{ state: "queued" }]);
      await vi.advanceTimersByTimeAsync(1);
      expect(polls).toHaveLength(2);
      vi.useRealTimers();
      await expect(polls[1]).resolves.toMatchObject({ requestId });
      await until(async () => (await requestRows(world))[0]?.state === "done");
    } finally {
      vi.useRealTimers();
      stop.abort();
      await work;
    }
  });
});
