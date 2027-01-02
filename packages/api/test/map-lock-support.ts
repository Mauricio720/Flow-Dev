import { expect, vi } from "vitest";
import type { mapCycleWorld } from "./map-cycle-support";

type Setup = Awaited<ReturnType<typeof mapCycleWorld>>["setup"];

export async function whileTheMapIsLocked(setup: Setup, writers: (() => Promise<unknown>)[]) {
  let running: Promise<PromiseSettledResult<unknown>[]> | undefined;
  await setup.client.begin(async (holder) => {
    await holder`select id from project_maps for update`;
    const started: Promise<unknown>[] = [];
    for (const write of writers) {
      started.push(write());
      running = Promise.allSettled(started);
      await vi.waitFor(async () => expect(await blockedBackends(setup)).toBe(started.length), { timeout: 10_000, interval: 20 });
    }
  });
  return running!;
}

async function blockedBackends(setup: Setup) {
  const [row] = await setup.client<{ total: number }[]>`select count(*)::int as total from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`;
  return row!.total;
}
