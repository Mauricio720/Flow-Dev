import { afterEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { terminalSessionHosts } from "../src/infra/database/schema";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { CASA } from "./two-machines-support";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

const TEN_MINUTES_MS = 600_000;

async function hostsFixture() {
  const { database } = await taskFixture();
  const hosts = new DrizzleSessionHostDao(database);
  const lastSignal = async (secondsAgo: number) => {
    await database.update(terminalSessionHosts).set({ lastSeenAt: sql`now() - make_interval(secs => ${secondsAgo})` }).where(eq(terminalSessionHosts.hostId, CASA));
  };
  const beat = (skewMs = 0) => hosts.beat({ hostId: CASA, workerId: "w1", heartbeatAt: new Date(Date.now() + skewMs) });
  return { database, hosts, beat, lastSignal };
}

describe("machine presence measured by the database clock", () => {
  it("V-05b is online 119 s after the last signal and offline at 120 s", async () => {
    const { hosts, beat, lastSignal } = await hostsFixture();
    await beat();
    await lastSignal(119);
    expect((await hosts.presence(CASA)).online).toBe(true);
    await lastSignal(120);
    expect((await hosts.presence(CASA)).online).toBe(false);
  });

  it("V-05c ignores a machine clock ten minutes ahead or behind", async () => {
    const { hosts, beat, lastSignal } = await hostsFixture();
    await beat(-TEN_MINUTES_MS);
    expect((await hosts.presence(CASA)).online).toBe(true);
    await beat(TEN_MINUTES_MS);
    await lastSignal(300);
    const presence = await hosts.presence(CASA);
    expect(presence.online).toBe(false);
    expect(Date.now() - presence.lastSeenAt!.getTime()).toBeGreaterThan(290_000);
  });

  it("uses the machine heartbeat only while the database signal is missing", async () => {
    const { database, hosts } = await hostsFixture();
    const heartbeatAt = new Date(Date.now() - TEN_MINUTES_MS);
    await database.insert(terminalSessionHosts).values({ hostId: CASA, workerId: "w1", heartbeatAt });
    expect(await hosts.presence(CASA)).toEqual({ online: false, lastSeenAt: heartbeatAt });
  });

  it("V-05d treats a machine that never sent a signal as offline", async () => {
    const { hosts } = await hostsFixture();
    expect(await hosts.presence(CASA)).toEqual({ online: false, lastSeenAt: null });
  });
});
