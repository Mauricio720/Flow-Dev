import type { AutomationDao } from "../../database/dao/automationDao";

export type RoundLimitReader = Pick<AutomationDao, "roundLimitFor">;
export const ROUND_LIMIT_FAILURE = "round_limit" as const;

export function reachedRoundLimit(input: { round: number; limit: number | null }) {
  return input.limit !== null && input.round >= input.limit;
}
