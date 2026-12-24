import type { AgentAccountDao } from "../../agent-accounts/agentAccountDao";
import type { AgentAccountProvider, AgentAccountRecord } from "../../agent-accounts/agentAccountTypes";
import type { SessionHostDao } from "../../terminal/sessionInteractionPorts";
import type { UsageLimitsDao, UsageLimitsRow } from "../../usage-limits/usageLimitsDao";
import type { CodexCatalogs } from "./accountCandidatePicker";

export type CandidateSourceData = { accounts: AgentAccountRecord[]; readings: UsageLimitsRow[]; codexCatalogs: CodexCatalogs };
type Deps = { accounts: Pick<AgentAccountDao, "listActive">; limits: Pick<UsageLimitsDao, "listForOwner">; hosts: Pick<SessionHostDao, "codexStatus">; hostId: string };

export class AccountCandidateSource {
  constructor(private readonly deps: Deps) {}

  async load(input: { ownerId: string; provider: AgentAccountProvider }): Promise<CandidateSourceData> {
    const [accounts, readings] = await Promise.all([this.deps.accounts.listActive({ ownerUserId: input.ownerId, hostId: this.deps.hostId }), this.deps.limits.listForOwner({ ownerId: input.ownerId, hostId: this.deps.hostId })]);
    const ofProvider = accounts.filter((account) => account.provider === input.provider);
    return { accounts: ofProvider, readings, codexCatalogs: await this.catalogsOf(input.provider, ofProvider) };
  }

  private async catalogsOf(provider: AgentAccountProvider, accounts: AgentAccountRecord[]): Promise<CodexCatalogs> {
    if (provider !== "codex") return new Map();
    const catalogs = new Map(accounts.map((account) => [account.id, account.codexCatalog] as const));
    return new Map([...catalogs, [null, await this.deps.hosts.codexStatus(this.deps.hostId)]]);
  }
}
