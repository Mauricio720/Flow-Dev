import type { ExecutionSessionRow } from "../../database/dao/terminalExecutionDao";
import { tokenTotalOf } from "./sessionTokenUsage";

export function sessionTokensView(tokens: ExecutionSessionRow["tokens"] | undefined) {
  if (!tokens) return null;
  const { at, ...totals } = tokens;
  return { ...totals, total: tokenTotalOf(totals), at: at.toISOString() };
}
