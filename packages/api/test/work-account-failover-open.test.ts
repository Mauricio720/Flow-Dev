import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createWorkAccountService } from "../src/infra/agentAccountComposition";
import { DrizzleTaskAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { closeTaskFixture } from "./task-api-support";
import { approvedWork, cleanupTerminalFolders, gitClone, linkClone, openInput } from "./terminal-support";
import { terminalHarness } from "./terminal-harness";
import { chooseAccount, enableFailover, FAILOVER_NOW, RESET_BEFORE_NOW, seedLoggedInAccount, seedReading } from "./work-account-failover-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function exhaustedWork(options: { enabled?: boolean; savedChoice?: boolean; resetsAt?: string } = {}) {
  const setup = await approvedWork();
  const pessoal = await seedLoggedInAccount(setup, "Pessoal");
  const trabalho = await seedLoggedInAccount(setup, "Trabalho");
  const extra = await seedLoggedInAccount(setup, "Extra");
  await chooseAccount(setup, pessoal.id);
  if (options.savedChoice !== false) await enableFailover(setup, options.enabled !== false);
  await seedReading(setup, { accountId: pessoal.id, percent: 100, ...(options.resetsAt ? { resetsAt: options.resetsAt } : {}) });
  await seedReading(setup, { accountId: trabalho.id, percent: 40 });
  await seedReading(setup, { accountId: extra.id, percent: 85 });
  const authorization = { requireOperate: async () => undefined } as never;
  const service = createWorkAccountService(setup.database, authorization, { hostId: machineIdentity(), now: () => FAILOVER_NOW });
  const resolve = () => service.resolve({ taskId: setup.taskId, agent: "claude", actorId: setup.ownerId, model: "opus" });
  return { setup, pessoal, trabalho, extra, resolve };
}

describe("work account resolution when the chosen account is exhausted", () => {
  it("V-03a opens the session in the account with most headroom", async () => {
    const { setup, pessoal, trabalho } = await exhaustedWork();
    const clone = await gitClone();
    await linkClone(setup, clone);
    const harness = await terminalHarness(setup);
    const opened = await harness.caller.terminal.open(openInput(setup));
    const [session] = await setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, opened.sessionId));
    expect(session?.agentAccountId).toBe(trabalho.id);
    expect(session?.agentAccountId).not.toBe(pessoal.id);
  });

  it("V-03b keeps the chosen account once its reset has passed", async () => {
    const { pessoal, resolve } = await exhaustedWork({ resetsAt: RESET_BEFORE_NOW });
    expect(await resolve()).toBe(pessoal.id);
  });

  it("V-03c keeps the chosen account when every account and the default login are exhausted", async () => {
    const { setup, pessoal, trabalho, extra, resolve } = await exhaustedWork();
    for (const accountId of [trabalho.id, extra.id, null]) await seedReading(setup, { accountId, percent: 100 });
    expect(await resolve()).toBe(pessoal.id);
  });

  it("V-03d leaves the work choice on the original account after opening elsewhere", async () => {
    const { setup, pessoal, trabalho, resolve } = await exhaustedWork();
    expect(await resolve()).toBe(trabalho.id);
    const choices = await new DrizzleTaskAgentAccountDao(setup.database).choicesOf(setup.taskId);
    expect(choices).toMatchObject([{ provider: "claude", accountId: pessoal.id, label: "Pessoal", version: 1 }]);
  });

  it("V-03f opens in another account when the work has no saved choice", async () => {
    const { trabalho, resolve } = await exhaustedWork({ savedChoice: false });
    expect(await resolve()).toBe(trabalho.id);
  });

  it("V-03e keeps the chosen account when the switch is off", async () => {
    const { pessoal, resolve } = await exhaustedWork({ enabled: false });
    expect(await resolve()).toBe(pessoal.id);
  });
});
