import type { AccountFailoverDao } from "../../agent-accounts/accountFailoverDao";
import type { AgentAccountDao } from "../../agent-accounts/agentAccountDao";
import type { SessionChainDao } from "../../database/dao/sessionChainDao";
import type { SessionSuccessionDao, SuccessionOldStatus } from "../../database/dao/sessionSuccessionDao";
import type { TerminalSessionDao, TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { SessionContextBuilder } from "../../terminal/sessionContext";
import { buildContinuationPrompt } from "../terminal/continuationPrompt";
import type { ContinuationTranscriptSource } from "../terminal/continuationTranscriptSource";
import { DEFAULT_LOGIN_LABEL, type AccountCandidatePicker } from "./accountCandidatePicker";
import type { AccountCandidateSource } from "./accountCandidateSource";

export type PendingMessage = { id: string; content: string };
export type SwitchSkipReason = "disabled" | "requested_stop" | "no_candidate" | "already_switched";
export type OnLimitInput = { session: TerminalSessionRecord; oldStatus: SuccessionOldStatus; reason: string; pendingMessage?: PendingMessage };
export type SwitchOutcome = { switched: true; successorId: string; fromLabel: string; toLabel: string } | { switched: false; reason: SwitchSkipReason };
export type AccountSwitchDeps = { failover: Pick<AccountFailoverDao, "find">; source: AccountCandidateSource; picker: AccountCandidatePicker; chain: SessionChainDao; succession: SessionSuccessionDao; transcripts: Pick<ContinuationTranscriptSource, "load" | "ownPrompt">; context: Pick<SessionContextBuilder, "prepare" | "writePrompt" | "discard">; accounts: Pick<AgentAccountDao, "findById">; sessions: Pick<TerminalSessionDao, "findById">; now: () => Date; log?: (message: string) => void };

const DEFAULT_ACCOUNT_LOG = "default";

export class AccountSwitchService {
  constructor(private readonly deps: AccountSwitchDeps) {}

  async onLimit(input: OnLimitInput): Promise<SwitchOutcome> {
    const { session } = input;
    const skipped = await this.skipReason(session);
    if (skipped) return this.skip(session.id, skipped);
    const data = await this.deps.source.load({ ownerId: session.userId, provider: session.agent });
    const left = await this.deps.chain.accountsLeftBy(session.id);
    const candidate = this.deps.picker.pick({ ...data, provider: session.agent, model: session.model ?? "", current: session.agentAccountId, left, now: this.deps.now() });
    if (!candidate) return this.skip(session.id, "no_candidate");
    const successorId = await this.succeed(input, candidate.accountId);
    if (!successorId) return this.skip(session.id, "already_switched");
    this.deps.log?.(`[accounts] switched session=${session.id} successor=${successorId} from=${session.agentAccountId ?? DEFAULT_ACCOUNT_LOG} to=${candidate.accountId ?? DEFAULT_ACCOUNT_LOG}`);
    return { switched: true, successorId, fromLabel: await this.labelOf(session.agentAccountId), toLabel: candidate.label };
  }

  private async skipReason(session: TerminalSessionRecord): Promise<SwitchSkipReason | null> {
    const state = await this.deps.failover.find(session.taskId);
    if (!state?.enabled) return "disabled";
    const current = (await this.deps.sessions.findById(session.id)) ?? session;
    return current.interruptRequestedAt || current.endRequestedAt ? "requested_stop" : null;
  }

  private skip(sessionId: string, reason: SwitchSkipReason): SwitchOutcome {
    this.deps.log?.(`[accounts] switch_skipped session=${sessionId} reason=${reason}`);
    return { switched: false, reason };
  }

  private async succeed(input: OnLimitInput, agentAccountId: string | null) {
    const successor = { id: crypto.randomUUID(), requestKey: crypto.randomUUID(), agentAccountId };
    await this.deps.context.prepare(successor.id);
    await this.deps.context.writePrompt(successor.id, await this.promptOf(input));
    const result = await this.deps.succession.succeed({ oldSessionId: input.session.id, oldStatus: input.oldStatus, reason: input.reason, at: this.deps.now(), successor });
    if (result !== "already_succeeded") return result.successorId;
    await this.deps.context.discard(successor.id).catch(() => undefined);
    return null;
  }

  private async promptOf(input: OnLimitInput) {
    const own = input.oldStatus === "launch_failed" ? await this.deps.transcripts.ownPrompt(input.session.id) : null;
    if (own !== null) return own;
    const loaded = await this.deps.transcripts.load(input.session.id);
    return buildContinuationPrompt({ ...loaded, pendingMessage: loaded.pendingMessage ?? input.pendingMessage?.content });
  }

  private async labelOf(accountId: string | null) {
    if (!accountId) return DEFAULT_LOGIN_LABEL;
    return (await this.deps.accounts.findById(accountId))?.label ?? DEFAULT_LOGIN_LABEL;
  }
}
