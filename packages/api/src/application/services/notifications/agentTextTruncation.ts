export const AGENT_TEXT_LIMIT = 3000;
const TRUNCATION_SUFFIX = "… continua no Flow Dev";

export function truncateAgentText(text: string): string {
  if (text.length <= AGENT_TEXT_LIMIT) return text;
  return `${text.slice(0, AGENT_TEXT_LIMIT)}${TRUNCATION_SUFFIX}`;
}
