import { eq } from "drizzle-orm";
import { AccountCandidatePicker } from "../src/application/services/agent-accounts/accountCandidatePicker";
import { AccountCandidateSource } from "../src/application/services/agent-accounts/accountCandidateSource";
import { AccountSwitchService } from "../src/application/services/agent-accounts/accountSwitchService";
import { ContinuationTranscriptSource } from "../src/application/services/terminal/continuationTranscriptSource";
import { DrizzleAccountFailoverDao } from "../src/infra/database/dao/agent-accounts/drizzleAccountFailoverDao";
import { DrizzleAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleContinuationTranscriptDao } from "../src/infra/database/dao/terminal/drizzleContinuationTranscriptDao";
import { DrizzleSessionChainDao } from "../src/infra/database/dao/terminal/drizzleSessionChainDao";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { DrizzleSessionSuccessionDao } from "../src/infra/database/dao/terminal/drizzleSessionSuccessionDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleUsageLimitsDao } from "../src/infra/database/dao/usage-limits/drizzleUsageLimitsDao";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { executionWorld, seedSession } from "./terminal-execution-support";
import { chooseAccount, enableFailover, FAILOVER_NOW, seedLoggedInAccount, seedReading } from "./work-account-failover-support";

export const ORIGINAL_PROMPT = "Prompt original da sessão";

export async function switchWorld(options: { enabled?: boolean; savedChoice?: boolean } = {}) {
  const world = await executionWorld();
  const { setup } = world;
  const pessoal = await seedLoggedInAccount(setup, "Pessoal");
  const trabalho = await seedLoggedInAccount(setup, "Trabalho");
  const extra = await seedLoggedInAccount(setup, "Extra");
  await chooseAccount(setup, pessoal.id);
  if (options.savedChoice !== false) await enableFailover(setup, options.enabled !== false);
  const written = new Map<string, string>();
  const context = { prepare: async () => ({ sessionDir: "", contextDir: "", attachmentsDir: "" }), writePrompt: async (id: string, prompt: string) => { written.set(id, prompt); }, discard: async () => undefined, readPrompt: async (id: string) => written.get(id) ?? ORIGINAL_PROMPT };
  const logs: string[] = [];
  const accounts = new DrizzleAgentAccountDao(setup.database);
  const source = new AccountCandidateSource({ accounts, limits: new DrizzleUsageLimitsDao(setup.database), hosts: new DrizzleSessionHostDao(setup.database), hostId: machineIdentity() });
  const chain = new DrizzleSessionChainDao(setup.database);
  const transcripts = new ContinuationTranscriptSource({ transcripts: new DrizzleContinuationTranscriptDao(setup.database), chain, context });
  const service = new AccountSwitchService({ failover: new DrizzleAccountFailoverDao(setup.database), source, picker: new AccountCandidatePicker(), chain, succession: new DrizzleSessionSuccessionDao(setup.database), transcripts, context, accounts, sessions: new DrizzleTerminalSessionDao(setup.database), now: () => FAILOVER_NOW, log: (message) => logs.push(message) });
  const session = (overrides: Record<string, unknown> = {}) => seedSession(world, { status: "running", runtime: "flow_dev", hostId: machineIdentity(), agentAccountId: pessoal.id, model: "opus", effort: "high", ...overrides });
  const reload = async (id: string) => (await setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, id)))[0]!;
  const onLimit = async (id: string, oldStatus: "ended" | "launch_failed" = "ended") => service.onLimit({ session: await reload(id) as never, oldStatus, reason: "limite" });
  const readings = async (percents: Array<[string | null, number]>) => { for (const [accountId, percent] of percents) await seedReading(setup, { accountId, percent }); };
  return { world, setup, pessoal, trabalho, extra, service, written, logs, session, reload, onLimit, readings };
}
