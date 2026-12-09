import { vi } from "vitest";
import { DrizzleSessionStatusDao } from "../../src/infra/database/dao/terminal/drizzleSessionStatusDao";
import { DrizzleSessionRequestDao } from "../../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { DrizzleTerminalSessionDao } from "../../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { SessionRequestBroker } from "../../src/application/services/terminal/sessionRequestBroker";
import { PendingRequestRegistry } from "../../src/application/services/terminal/pendingRequestRegistry";
import { InflightTracker } from "../../src/application/services/terminal/inflightTracker";
import { SessionRequestGate } from "../../src/application/services/terminal/sessionRequestGate";
import type { WorkerWorld } from "../session-worker-support";
import { realRecorder } from "./notificationPoints";

export function blockSettledTransition() {
  let release!: () => void;
  let entered!: () => void;
  let inserted!: () => void;
  const insertedPromise = new Promise<void>((resolve) => { inserted = resolve; });
  const barrier = new Promise<void>((resolve) => { release = resolve; });
  const enteredPromise = new Promise<void>((resolve) => { entered = resolve; });
  const original = DrizzleSessionStatusDao.prototype.transition;
  const spy = vi.spyOn(DrizzleSessionStatusDao.prototype, "transition").mockImplementation(async function (this: DrizzleSessionStatusDao, sessionId, signal) {
    if (signal === "requests_settled") { entered(); await barrier; }
    return original.call(this, sessionId, signal);
  });
  const originalInsert = DrizzleSessionRequestDao.prototype.insertRequest;
  const insertSpy = vi.spyOn(DrizzleSessionRequestDao.prototype, "insertRequest").mockImplementation(async function (this: DrizzleSessionRequestDao, input) {
    await enteredPromise;
    const result = await originalInsert.call(this, input);
    inserted();
    return result;
  });
  return { entered: enteredPromise, inserted: insertedPromise, release, restore: () => { spy.mockRestore(); insertSpy.mockRestore(); } };
}

export async function sessionNotificationBroker(context: WorkerWorld, sessionId: string) {
  const database = context.setup.database;
  const session = await new DrizzleTerminalSessionDao(database).findById(sessionId);
  if (!session) throw new Error("session missing");
  const tracker = new InflightTracker();
  const registry = new PendingRequestRegistry();
  const broker = new SessionRequestBroker({ requests: new DrizzleSessionRequestDao(database), status: new DrizzleSessionStatusDao(database), registry, tracker, gate: new SessionRequestGate(), log: context.log, notifications: realRecorder(database) });
  return { broker, session, tracker, registry };
}
