export type AccountFailoverRecord = { enabled: boolean; version: number };

export interface AccountFailoverDao {
  find(taskId: string): Promise<AccountFailoverRecord | null>;
  save(input: { taskId: string; enabled: boolean; version: number; userId: string }): Promise<AccountFailoverRecord | "stale">;
}
