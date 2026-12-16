import { eq } from "drizzle-orm";
import type { SaveSessionTokensInput, SessionTokenDao, StoredSessionTokens } from "../../../../application/database/dao/sessionTokenDao";
import type { RuntimeTokenTotals } from "../../../../application/terminal/agentSessionRuntime";
import type { Database } from "../../client";
import { taskTerminalSessions } from "../../schema";

type TokenColumns = Pick<typeof taskTerminalSessions.$inferSelect, "tokensInput" | "tokensCacheRead" | "tokensCacheWrite" | "tokensOutput">;

export function totalsOfColumns(row: TokenColumns): RuntimeTokenTotals | null {
  if (row.tokensInput === null || row.tokensCacheRead === null || row.tokensCacheWrite === null || row.tokensOutput === null) return null;
  return { input: row.tokensInput, cacheRead: row.tokensCacheRead, cacheWrite: row.tokensCacheWrite, output: row.tokensOutput };
}

export class DrizzleSessionTokenDao implements SessionTokenDao {
  constructor(private readonly database: Database) {}

  async read(sessionId: string): Promise<StoredSessionTokens> {
    const [row] = await this.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId)).limit(1);
    return { shown: row ? totalsOfColumns(row) : null, base: row?.tokensBase ?? null };
  }

  async save(input: SaveSessionTokensInput): Promise<void> {
    const { shown } = input;
    const values = { tokensInput: shown.input, tokensCacheRead: shown.cacheRead, tokensCacheWrite: shown.cacheWrite, tokensOutput: shown.output, tokensBase: input.base, tokensAt: input.at };
    await this.database.update(taskTerminalSessions).set(values).where(eq(taskTerminalSessions.id, input.sessionId));
  }
}
