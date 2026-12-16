import type { UsageLimitsView, UsageProvider } from "./usageLimitsTypes";

export type UsageLimitsRow = {
  accountId: string | null;
  provider: UsageProvider;
  limits: UsageLimitsView | null;
  readAt: Date | null;
  failedAt: Date | null;
  failure: string | null;
};

export type LoggedInAccount = { id: string; provider: UsageProvider };

export type UsageLimitsTarget = { hostId: string; provider: UsageProvider; accountId: string | null };

export interface UsageLimitsDao {
  saveRead(input: UsageLimitsTarget & { limits: UsageLimitsView; at: Date }): Promise<void>;
  saveFailure(input: UsageLimitsTarget & { failure: string; at: Date }): Promise<void>;
  listForOwner(input: { ownerId: string; hostId: string }): Promise<UsageLimitsRow[]>;
  listForAccounts(input: { accountIds: string[]; hostId: string }): Promise<UsageLimitsRow[]>;
  listLoggedInAccounts(hostId: string): Promise<LoggedInAccount[]>;
}
