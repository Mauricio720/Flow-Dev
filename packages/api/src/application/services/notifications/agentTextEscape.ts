const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const TELEGRAM_LINK_PATTERN = /^https?:\/\//i;

export function escapeAgentHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]!);
}

export function safeTelegramHref(href: string): string | null {
  const normalized = href.trim();
  return TELEGRAM_LINK_PATTERN.test(normalized) ? normalized : null;
}
