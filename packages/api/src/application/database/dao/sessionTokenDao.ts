import type { RuntimeTokenTotals } from "../../terminal/agentSessionRuntime";

export type StoredSessionTokens = { shown: RuntimeTokenTotals | null; base: RuntimeTokenTotals | null };
export type SaveSessionTokensInput = { sessionId: string; shown: RuntimeTokenTotals; base: RuntimeTokenTotals | null; at: Date };

export interface SessionTokenDao {
  read(sessionId: string): Promise<StoredSessionTokens>;
  save(input: SaveSessionTokensInput): Promise<void>;
}
