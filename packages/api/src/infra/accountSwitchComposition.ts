import { AccountCandidatePicker } from "../application/services/agent-accounts/accountCandidatePicker";
import { AccountCandidateSource } from "../application/services/agent-accounts/accountCandidateSource";
import { AccountSwitchService } from "../application/services/agent-accounts/accountSwitchService";
import { ContinuationTranscriptSource } from "../application/services/terminal/continuationTranscriptSource";
import { DrizzleAccountFailoverDao } from "./database/dao/agent-accounts/drizzleAccountFailoverDao";
import { DrizzleAgentAccountDao } from "./database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleContinuationTranscriptDao } from "./database/dao/terminal/drizzleContinuationTranscriptDao";
import { DrizzleSessionChainDao } from "./database/dao/terminal/drizzleSessionChainDao";
import { DrizzleSessionHostDao } from "./database/dao/terminal/drizzleSessionHostDao";
import { DrizzleSessionSuccessionDao } from "./database/dao/terminal/drizzleSessionSuccessionDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleUsageLimitsDao } from "./database/dao/usage-limits/drizzleUsageLimitsDao";
import type { Database } from "./database/client";
import { FileSessionContextBuilder } from "./terminal/fileSessionContextBuilder";

export type AccountSwitchOptions = { env: NodeJS.ProcessEnv; hostId: string; now: () => Date; log?: (message: string) => void };

export function createAccountSwitchService(database: Database, options: AccountSwitchOptions) {
  const accounts = new DrizzleAgentAccountDao(database);
  const context = new FileSessionContextBuilder(options.env);
  const source = new AccountCandidateSource({ accounts, limits: new DrizzleUsageLimitsDao(database), hosts: new DrizzleSessionHostDao(database), hostId: options.hostId });
  const chain = new DrizzleSessionChainDao(database);
  const transcripts = new ContinuationTranscriptSource({ transcripts: new DrizzleContinuationTranscriptDao(database), chain, context });
  return new AccountSwitchService({ failover: new DrizzleAccountFailoverDao(database), source, picker: new AccountCandidatePicker(), chain, succession: new DrizzleSessionSuccessionDao(database), transcripts, context, accounts, sessions: new DrizzleTerminalSessionDao(database), now: options.now, log: options.log ?? console.info });
}
