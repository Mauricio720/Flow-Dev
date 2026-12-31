export type AccountFailoverRecord = { enabled: boolean; version: number };

export const DEFAULT_ACCOUNT_FAILOVER: AccountFailoverRecord = { enabled: true, version: 0 };

export const failoverOf = (record: AccountFailoverRecord | null) => record ?? DEFAULT_ACCOUNT_FAILOVER;

export interface AccountFailoverDao {
  find(taskId: string): Promise<AccountFailoverRecord | null>;
  save(input: { taskId: string; enabled: boolean; version: number; userId: string }): Promise<AccountFailoverRecord | "stale">;
}
