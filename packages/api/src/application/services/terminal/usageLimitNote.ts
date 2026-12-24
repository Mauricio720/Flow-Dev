// Matches "resets 8:30pm" (Claude) and "try again at 8:30 PM" (Codex); a reset given as a date is left out.
const RESET_TIME = /(?:resets|try again at)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i;
const HOURS_PER_HALF_DAY = 12;
const AFTERNOON = "pm";
const ZERO_MINUTES = "00";

export const USAGE_LIMIT_NOTE_PREFIX = "Limite de uso da conta";

export type NoOtherAccountProvider = "claude" | "codex";

const PROVIDER_NAMES: Record<NoOtherAccountProvider, string> = { claude: "Claude Code", codex: "Codex" };

export function noOtherAccountSentence(provider: NoOtherAccountProvider) {
  return `Nenhuma outra conta do ${PROVIDER_NAMES[provider]} tem limite disponível.`;
}

export function usageLimitNote(label: string, detail?: string, noOtherAccount?: NoOtherAccountProvider) {
  const reached = `${USAGE_LIMIT_NOTE_PREFIX} ${label} atingido`;
  const resetAt = detail ? usageLimitResetTime(detail) : null;
  const note = resetAt ? `${reached}. Libera às ${resetAt}; tente de novo depois disso ou use outra conta.` : reached;
  if (!noOtherAccount) return note;
  return `${note}${note.endsWith(".") ? "" : "."} ${noOtherAccountSentence(noOtherAccount)}`;
}

export function isUsageLimitNote(content: string) {
  return content.startsWith(USAGE_LIMIT_NOTE_PREFIX);
}

export function usageLimitResetTime(detail: string): string | null {
  const match = RESET_TIME.exec(detail);
  if (!match) return null;
  const [, hour, minutes = ZERO_MINUTES, period] = match;
  return `${String(dayHour(Number(hour), period)).padStart(2, "0")}:${minutes}`;
}

function dayHour(hour: number, period: string | undefined) {
  if (!period) return hour;
  const morningHour = hour % HOURS_PER_HALF_DAY;
  return period.toLowerCase() === AFTERNOON ? morningHour + HOURS_PER_HALF_DAY : morningHour;
}
