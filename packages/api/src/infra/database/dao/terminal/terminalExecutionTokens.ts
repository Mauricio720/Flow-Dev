import type { RuntimeTokenTotals } from "../../../../application/terminal/agentSessionRuntime";
import { taskTerminalSessions } from "../../schema";
import { totalsOfColumns } from "./drizzleSessionTokenDao";

export const EXECUTION_TOKEN_COLUMNS = { tokensInput: taskTerminalSessions.tokensInput, tokensCacheRead: taskTerminalSessions.tokensCacheRead, tokensCacheWrite: taskTerminalSessions.tokensCacheWrite, tokensOutput: taskTerminalSessions.tokensOutput, tokensAt: taskTerminalSessions.tokensAt };

type TokenRow = Pick<typeof taskTerminalSessions.$inferSelect, "tokensInput" | "tokensCacheRead" | "tokensCacheWrite" | "tokensOutput" | "tokensAt">;

export function executionTokensOf(row: TokenRow): (RuntimeTokenTotals & { at: Date }) | null {
  const totals = totalsOfColumns(row);
  return totals && row.tokensAt ? { ...totals, at: row.tokensAt } : null;
}
