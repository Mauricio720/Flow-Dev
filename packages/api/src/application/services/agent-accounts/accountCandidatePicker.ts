import type { AgentAccountProvider, AgentAccountRecord } from "../../agent-accounts/agentAccountTypes";
import type { CodexStatus } from "../../terminal/codexCatalog";
import type { UsageLimitsRow } from "../../usage-limits/usageLimitsDao";
import { headroomOf, isExhausted } from "./accountExhaustion";

export const DEFAULT_LOGIN_LABEL = "Login padrão";
const LOGGED_IN_STATUS = "logged_in";

export type Candidate = { accountId: string | null; label: string; headroom: number | null; createdAt: Date | null };
export type CodexCatalogs = ReadonlyMap<string | null, CodexStatus | null>;
export type PickInput = { provider: AgentAccountProvider; model: string; current: string | null; left: (string | null)[]; accounts: AgentAccountRecord[]; readings: UsageLimitsRow[]; codexCatalogs: CodexCatalogs; now: Date };

export class AccountCandidatePicker {
  pick(input: PickInput): Candidate | null {
    const candidates = this.candidatesOf(input).filter((candidate) => this.isEligible(candidate, input));
    return candidates.sort(compareCandidates)[0] ?? null;
  }

  isExhausted(reading: UsageLimitsRow | undefined, now: Date): boolean {
    return isExhausted(reading, now);
  }

  private candidatesOf(input: PickInput): Candidate[] {
    const owned = input.accounts.filter((account) => isUsableAccount(account, input.provider));
    const fromAccounts = owned.map((account) => candidateOf({ accountId: account.id, label: account.label, createdAt: account.createdAt }, readingOf(input, account.id)));
    return [...fromAccounts, candidateOf({ accountId: null, label: DEFAULT_LOGIN_LABEL, createdAt: null }, readingOf(input, null))];
  }

  private isEligible(candidate: Candidate, input: PickInput) {
    if (candidate.accountId === input.current || input.left.includes(candidate.accountId)) return false;
    if (this.isExhausted(readingOf(input, candidate.accountId), input.now)) return false;
    return input.provider !== "codex" || offersModel(input.codexCatalogs.get(candidate.accountId), input.model);
  }
}

function isUsableAccount(account: AgentAccountRecord, provider: AgentAccountProvider) {
  return account.provider === provider && account.status === LOGGED_IN_STATUS && !account.removedAt;
}

function readingOf(input: PickInput, accountId: string | null) {
  return input.readings.find((row) => row.provider === input.provider && row.accountId === accountId);
}

function candidateOf(base: Omit<Candidate, "headroom">, reading: UsageLimitsRow | undefined): Candidate {
  return { ...base, headroom: headroomOf(reading) };
}

function offersModel(catalog: CodexStatus | null | undefined, model: string) {
  if (!catalog || !model) return true;
  return catalog.models.some((option) => option.id === model);
}

function compareCandidates(left: Candidate, right: Candidate) {
  if ((left.headroom === null) !== (right.headroom === null)) return left.headroom === null ? 1 : -1;
  if (left.headroom !== right.headroom) return (right.headroom ?? 0) - (left.headroom ?? 0);
  if ((left.createdAt === null) !== (right.createdAt === null)) return left.createdAt === null ? 1 : -1;
  return (left.createdAt?.getTime() ?? 0) - (right.createdAt?.getTime() ?? 0);
}
