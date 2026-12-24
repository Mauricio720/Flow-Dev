import { afterEach, describe, expect, it } from "vitest";
import { DrizzleAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleAgentAccountDao";
import { notificationDeliveries, notificationInbox } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { messagesOf } from "./session-worker-support";
import { FAILOVER_NOW } from "./work-account-failover-support";
import { HOLD, LIMIT_AT_START, LIMIT_IN_TURN, limitWorld, type LimitWorld } from "./session-limit-switch-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const NO_OTHER_ACCOUNT = "Nenhuma outra conta do Claude Code tem limite disponível.";
const notesOf = async (world: LimitWorld, sessionId: string) => (await messagesOf(world, sessionId)).filter((row) => row.role === "system").map((row) => row.content);
const kindsOf = async (world: LimitWorld) => (await world.setup.database.select().from(notificationInbox)).map((row) => row.kind).sort();

describe("limit without a switch", () => {
  it("V-08b keeps today's behavior and adds the sentence when every other account is exhausted", async () => {
    const world = await limitWorld({ scripts: [LIMIT_IN_TURN], percents: [30, 100, 100] });
    const sessionId = await world.open();
    await world.tickAndSettle();
    const rows = await world.sessions();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "interrupted" });
    const [note] = (await notesOf(world, sessionId)).filter((content) => content.startsWith("Limite de uso da conta Pessoal"));
    expect(note).toContain("Libera às 20:30");
    expect(note).toContain(NO_OTHER_ACCOUNT);
    expect(await kindsOf(world)).toContain("EV-20");
  });

  it("V-08c adds the sentence when the chosen account is the only usable one", async () => {
    const world = await limitWorld({ scripts: [LIMIT_AT_START] });
    const accounts = new DrizzleAgentAccountDao(world.setup.database);
    for (const account of [world.trabalho, world.extra]) await accounts.saveCheck({ id: account.id, status: "logged_out", identity: null, plan: null, checkedAt: FAILOVER_NOW });
    const sessionId = await world.open();
    await world.tickAndSettle();
    expect(await world.sessions()).toHaveLength(1);
    expect((await notesOf(world, sessionId)).join("\n")).toContain(NO_OTHER_ACCOUNT);
  });

  it("V-08d keeps the limit note and EV-20 as today, without a successor, when the switch is off", async () => {
    const world = await limitWorld({ scripts: [LIMIT_IN_TURN, HOLD], enabled: false });
    const sessionId = await world.open();
    await world.tickAndSettle();
    const rows = await world.sessions();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "interrupted" });
    const notes = (await notesOf(world, sessionId)).join("\n");
    expect(notes).toContain("Libera às 20:30");
    expect(notes).not.toContain(NO_OTHER_ACCOUNT);
    expect(await kindsOf(world)).toContain("EV-20");
  });

  it("V-09e records only the bell notification on a switch, with no e-mail or Telegram delivery", async () => {
    const world = await limitWorld({ scripts: [LIMIT_IN_TURN, HOLD] });
    await world.open();
    await world.tickAndSettle();
    expect(await kindsOf(world)).toEqual(["EV-28"]);
    expect(await world.setup.database.select().from(notificationDeliveries)).toEqual([]);
    expect(JSON.stringify(world.log.entries)).not.toContain("@");
  });
});
