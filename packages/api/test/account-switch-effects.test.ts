import { afterEach, describe, expect, it } from "vitest";
import { AccountSwitchEffects } from "../src/application/services/agent-accounts/accountSwitchEffects";
import { SWITCH_OLD_NOTE, SWITCH_SUCCESSOR_NOTE } from "../src/application/services/agent-accounts/accountSwitchCopy";
import { toInboxItem } from "../src/application/services/notifications/inboxListMapping";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { notificationDeliveries, notificationInbox, taskTerminalMessages } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { realRecorder, RECORDED_AT } from "./support/notificationPoints";
import { successionWorld } from "./session-succession-support";

afterEach(closeTaskFixture);

async function effectsWorld() {
  const world = await successionWorld();
  const { setup } = world;
  const cancelled: string[] = [];
  const effects = new AccountSwitchEffects({ messages: new DrizzleSessionMessageDao(setup.database), cancellation: { cancelAll: async (id: string) => { cancelled.push(id); return []; } }, notifications: realRecorder(setup.database), now: () => RECORDED_AT });
  const old = await world.runningSession({ agentAccountId: world.account.id });
  const successor = await world.runningSession();
  const apply = (labels: { fromLabel: string; toLabel: string }) => effects.apply(old as never, { successorId: successor.id, ...labels });
  return { ...world, old, successor, apply, cancelled };
}

describe("AccountSwitchEffects", () => {
  it("V-09a writes the fixed notes on both sessions without any account name, e-mail or path", async () => {
    const { apply, old, successor, setup, cancelled } = await effectsWorld();
    await apply({ fromLabel: "Pessoal", toLabel: "Trabalho" });
    const rows = await setup.database.select().from(taskTerminalMessages);
    const bySession = Object.fromEntries(rows.map((row) => [row.sessionId, row]));
    expect(bySession[old.id]).toMatchObject({ role: "system", content: SWITCH_OLD_NOTE });
    expect(bySession[successor.id]).toMatchObject({ role: "system", content: SWITCH_SUCCESSOR_NOTE });
    expect(rows.map((row) => row.content).join(" ")).not.toMatch(/Pessoal|Trabalho|@|\//);
    expect(cancelled).toEqual([old.id]);
  });

  it("V-09b records EV-28 only in the bell, with both names, and sends no e-mail or Telegram", async () => {
    const { apply, successor, setup } = await effectsWorld();
    await apply({ fromLabel: "Pessoal", toLabel: "Trabalho" });
    const inbox = await setup.database.select().from(notificationInbox);
    expect(inbox).toHaveLength(1);
    expect(inbox[0]).toMatchObject({ kind: "EV-28", userId: setup.ownerId, taskId: setup.taskId, refs: { sessionId: successor.id } });
    expect(toInboxItem(inbox[0]!).subject).toBe("a conta Pessoal atingiu o limite; o trabalho continua na conta Trabalho");
    expect(await setup.database.select().from(notificationDeliveries)).toEqual([]);
  });

  it("V-09c names the default login when the work moves to it", async () => {
    const { apply, setup } = await effectsWorld();
    await apply({ fromLabel: "Pessoal", toLabel: "Login padrão" });
    const [row] = await setup.database.select().from(notificationInbox);
    expect(toInboxItem(row!).subject).toBe("a conta Pessoal atingiu o limite; o trabalho continua na conta Login padrão");
  });
});
