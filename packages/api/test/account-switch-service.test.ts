import { afterEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleTaskAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { closeTaskFixture } from "./task-api-support";
import { ORIGINAL_PROMPT, switchWorld } from "./account-switch-support";

afterEach(closeTaskFixture);

describe("AccountSwitchService.onLimit", () => {
  it("V-04k does nothing when the switch is off and logs why", async () => {
    const { session, onLimit, setup, logs } = await switchWorld({ enabled: false });
    const old = await session();
    expect(await onLimit(old.id)).toEqual({ switched: false, reason: "disabled" });
    expect(await setup.database.select().from(taskTerminalSessions)).toHaveLength(1);
    expect(logs).toEqual([`[accounts] switch_skipped session=${old.id} reason=disabled`]);
  });

  it("V-04p switches a work without a saved choice", async () => {
    const { session, onLimit } = await switchWorld({ savedChoice: false });
    expect(await onLimit((await session()).id)).toMatchObject({ switched: true });
  });

  it("V-04l never switches after the person asked to stop or end", async () => {
    const { session, onLimit, setup } = await switchWorld();
    for (const flag of [{ interruptRequestedAt: new Date() }, { endRequestedAt: new Date() }]) {
      const old = await session(flag);
      expect(await onLimit(old.id)).toEqual({ switched: false, reason: "requested_stop" });
    }
    expect(await setup.database.select().from(taskTerminalSessions)).toHaveLength(2);
  });

  it("V-04m opens the successor in the account with most headroom and leaves the work choice alone", async () => {
    const { session, onLimit, readings, trabalho, extra, pessoal, setup, written, logs } = await switchWorld();
    await readings([[pessoal.id, 100], [trabalho.id, 40], [extra.id, 85]]);
    const old = await session();
    const outcome = await onLimit(old.id);
    expect(outcome).toMatchObject({ switched: true, fromLabel: "Pessoal", toLabel: "Trabalho" });
    const successorId = (outcome as { successorId: string }).successorId;
    const [successor] = await setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, successorId));
    expect(successor).toMatchObject({ agentAccountId: trabalho.id, continuesSessionId: old.id, status: "opening" });
    expect(written.get(successorId)).toContain(ORIGINAL_PROMPT);
    expect(await new DrizzleTaskAgentAccountDao(setup.database).choicesOf(setup.taskId)).toMatchObject([{ accountId: pessoal.id }]);
    expect(logs).toEqual([`[accounts] switched session=${old.id} successor=${successorId} from=${pessoal.id} to=${trabalho.id}`]);
  });

  it("V-04n never goes back to an account the chain left and stops when none remains", async () => {
    const { session, onLimit, readings, trabalho, extra, pessoal, reload } = await switchWorld();
    await readings([[pessoal.id, 0], [trabalho.id, 10], [extra.id, 50], [null, 100]]);
    const first = await onLimit((await session()).id);
    const firstId = (first as { successorId: string }).successorId;
    expect((await reload(firstId)).agentAccountId).toBe(trabalho.id);
    const second = await onLimit(firstId);
    expect((await reload((second as { successorId: string }).successorId)).agentAccountId).toBe(extra.id);
    expect(await onLimit((second as { successorId: string }).successorId)).toEqual({ switched: false, reason: "no_candidate" });
  });

  it("V-04o creates the successor within 5 seconds, from stored data only", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-23T14:32:00Z") });
    try {
      const { session, onLimit, readings, pessoal, trabalho, setup } = await switchWorld();
      await readings([[pessoal.id, 100], [trabalho.id, 10]]);
      const old = await session();
      const started = performance.now();
      const outcome = await onLimit(old.id);
      expect(performance.now() - started).toBeLessThan(5000);
      expect(outcome).toMatchObject({ switched: true });
      const [created] = await setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.continuesSessionId, old.id));
      expect(created?.preparedAt?.toISOString()).toBe("2026-11-23T14:32:00.000Z");
    } finally { vi.useRealTimers(); }
  });
});
