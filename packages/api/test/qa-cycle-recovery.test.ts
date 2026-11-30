import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { reviewOpenRequestKey } from "../src/application/services/review/reviewRequestKeys";
import { ScriptedSessionRuntime } from "../src/infra/terminal/scriptedSessionRuntime";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("QA cycle recovery", () => {
  it("V-05e reuses the QA launch key after restart before session registration", async () => {
    const world = await qaCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    const dao = new DrizzleReviewCycleWorkerDao(world.setup.database);
    let failRegistration = true;
    const injected = new Proxy(dao, { get(target, key) {
      if (key === "setSession" && failRegistration) return async () => { failRegistration = false; throw new Error("falha após abrir sessão QA"); };
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    } });
    const crashedRuntime = new ScriptedSessionRuntime({ script: [{ kind: "wait_message" }] });
    const crashed = world.build({ reviewCycles: injected, runtimes: { claude: crashedRuntime } });
    await crashed.supervisor.tick();
    await crashed.idle();
    const [launched] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    expect(launched).toMatchObject({ purpose: "qa", reviewCycleId: world.qaCycle.id, requestKey: reviewOpenRequestKey({ cycleId: world.qaCycle.id, role: "qa_plan", attempt: 1 }) });

    const resumedRuntime = new ScriptedSessionRuntime({ script: [{ kind: "wait_message" }] });
    const resumed = world.build({ workerId: "worker-2", runtimes: { claude: resumedRuntime } });
    await resumed.supervisor.tick();
    await resumed.idle();
    expect(resumedRuntime.starts).toHaveLength(1);
    expect(resumedRuntime.starts[0]?.sessionId).toBe(launched!.id);
    expect(await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id))).toHaveLength(1);
  });
});
