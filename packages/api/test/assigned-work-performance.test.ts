import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { assignedFixture, closeAssigned, resetAssigned, type AssignedFixture } from "./assigned-support";
import { seedActivityWork, seedSessionEvents } from "./assigned-activity-support";

const WORK_COUNT = 20;
const EVENTS_PER_SESSION = 5_000;
const SAMPLE_COUNT = 20;
const P95_RANK = 19;
const P95_BUDGET_MS = 500;
const CLAIMED_AT = new Date("2026-11-25T13:57:00Z");
const OPENED_AT = new Date("2026-11-26T09:00:00Z");

let f: AssignedFixture;

beforeAll(async () => {
  f = await assignedFixture();
  await resetAssigned(f);
  const taskIds: string[] = [];
  for (let index = 0; index < WORK_COUNT; index++) taskIds.push(await seedActivityWork(f, CLAIMED_AT));
  await seedSessionEvents(f, { taskIds, eventsPerSession: EVENTS_PER_SESSION, openedAt: OPENED_AT });
});
afterAll(closeAssigned);

const readPage = () => f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: WORK_COUNT });

async function timedRead() {
  const startedAt = performance.now();
  const page = await readPage();
  return { page, elapsedMs: performance.now() - startedAt };
}

describe("assigned work active page performance", () => {
  it("V-11a answers a page of 20 works with 5 000 events each within 500 ms at p95", async () => {
    const [events] = await f.database.execute<{ total: number }>(sql`select count(*)::int as total from task_terminal_events`);
    expect(events!.total).toBe(WORK_COUNT * EVENTS_PER_SESSION);
    const warmUp = await readPage();
    expect(warmUp.items).toHaveLength(WORK_COUNT);
    expect(warmUp.items.every((item) => item.progress.stage === "execution")).toBe(true);
    const samples: number[] = [];
    for (let index = 0; index < SAMPLE_COUNT; index++) samples.push((await timedRead()).elapsedMs);
    samples.sort((left, right) => left - right);
    const p95 = samples[P95_RANK - 1]!;
    console.info(`V-11a active p95=${p95.toFixed(1)}ms min=${samples[0]!.toFixed(1)}ms max=${samples.at(-1)!.toFixed(1)}ms samples=${samples.map((ms) => ms.toFixed(1)).join(",")}`);
    expect(p95).toBeLessThanOrEqual(P95_BUDGET_MS);
  });
});
