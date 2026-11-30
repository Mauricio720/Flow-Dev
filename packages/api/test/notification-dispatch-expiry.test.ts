import { describe, expect, it } from "vitest";
import { notificationDeliveries } from "../src/infra/database/schema";
import { insertEvent, now, setupDispatch } from "./support/notificationDispatchSetup";
import { closeTaskFixture } from "./task-api-support";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const DISPATCH_DELAY_MS = 2 * MINUTE_MS;
const stateOf = async (setup: Awaited<ReturnType<typeof setupDispatch>>, id: string) => (await setup.database.select().from(notificationDeliveries)).find((row) => row.id === id);
const insertCreatedAt = (setup: Awaited<ReturnType<typeof setupDispatch>>, id: string, createdAt: Date) => insertEvent(setup, id, new Date(createdAt.getTime() + DISPATCH_DELAY_MS), createdAt);

describe("notification delivery expiry", () => {
  it("measures the 24 hour window from the transition, not from the due time", async () => {
    const setup = await setupDispatch();
    try {
      const [late, inside] = [crypto.randomUUID(), crypto.randomUUID()];
      await insertCreatedAt(setup, late, new Date(now.getTime() - DAY_MS - MINUTE_MS));
      await insertCreatedAt(setup, inside, new Date(now.getTime() - DAY_MS + MINUTE_MS));
      expect(await setup.dispatcher.tick()).toBe(1);
      expect(await stateOf(setup, late)).toMatchObject({ state: "discarded", discardReason: "expired" });
      expect(await stateOf(setup, inside)).toMatchObject({ state: "sent" });
    } finally { await closeTaskFixture(); }
  });
  it("sends the valid rows and expires the old ones when the worker returns after three hours", async () => {
    const afterStop = new Date(now.getTime() + 3 * HOUR_MS);
    const setup = await setupDispatch(false, () => afterStop);
    try {
      const [valid, old] = [crypto.randomUUID(), crypto.randomUUID()];
      await insertCreatedAt(setup, valid, now);
      await insertCreatedAt(setup, old, new Date(afterStop.getTime() - DAY_MS - HOUR_MS));
      expect(await setup.dispatcher.tick()).toBe(1);
      expect(await stateOf(setup, valid)).toMatchObject({ state: "sent", sentAt: afterStop });
      expect(await stateOf(setup, old)).toMatchObject({ state: "discarded", discardReason: "expired" });
    } finally { await closeTaskFixture(); }
  });
});
