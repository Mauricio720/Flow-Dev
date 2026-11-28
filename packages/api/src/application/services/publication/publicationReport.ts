import { INVALID_URL_REASON, MALFORMED_REPORT_REASON, NO_REPORT_REASON, PUBLICATION_REASON_MAX_LENGTH, PUBLICATION_REPORT_MAX_BYTES, REPORT_TRUNCATION_MARKER } from "./publicationReasons";

export type PublicationCategory = "report_blocked" | "no_report" | "malformed" | "invalid_url" | "session_ended" | "launch_failed";
export type PublicationOutcome = { category: PublicationCategory | null; state: "opened" | "blocked"; prUrl: string | null; reason: string | null; commits: string[]; leftOut: string[]; report: string | null };
type Repository = { owner: string; name: string };

export function parsePublicationReport(input: { text: string | null; repository: Repository }): PublicationOutcome {
  if (input.text === null) return blocked(NO_REPORT_REASON, null, "no_report");
  const fields = parseFields(input.text);
  if (!fields.status) return blocked(MALFORMED_REPORT_REASON, input.text, "malformed");
  if (fields.status === "BLOCKED") return fields.reason ? blocked(clipReason(fields.reason), input.text, "report_blocked", fields) : blocked(MALFORMED_REPORT_REASON, input.text, "malformed");
  if (!fields.url || !isRepositoryPullRequest(fields.url, input.repository)) return blocked(INVALID_URL_REASON, input.text, "invalid_url", fields);
  return { category: null, state: "opened", prUrl: fields.url, reason: null, commits: fields.commits, leftOut: fields.leftOut, report: clipReport(input.text) };
}

function blocked(reason: string, report: string | null, category: PublicationCategory, fields = emptyFields()): PublicationOutcome {
  return { category, state: "blocked", prUrl: null, reason, commits: fields.commits, leftOut: fields.leftOut, report: report === null ? null : clipReport(report) };
}

function parseFields(text: string) {
  const lines = text.split(/\r?\n/);
  const status = valueOf(lines, "status")?.toUpperCase();
  const url = valueOf(lines, "url");
  const reason = valueOf(lines, "reason");
  return { status: status === "OPENED" || status === "BLOCKED" ? status : null, url: url ?? null, reason: reason ?? null, commits: sectionItems(lines, "Commits"), leftOut: sectionItems(lines, "Left out") };
}

function valueOf(lines: string[], field: string) {
  const pattern = new RegExp(`^\\s*${field}\\s*:\\s*(.*?)\\s*$`, "i");
  return lines.map((line) => line.match(pattern)?.[1]).find((value) => value !== undefined);
}

function sectionItems(lines: string[], section: string) {
  const heading = new RegExp(`^\\s*##\\s+${section}\\s*$`, "i");
  const start = lines.findIndex((line) => heading.test(line));
  if (start < 0) return [];
  const items: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\s*##\s+/.test(line)) break;
    const item = line.match(/^\s*[-*]\s+(.+?)\s*$/)?.[1];
    if (item) items.push(item);
  }
  return items;
}

function isRepositoryPullRequest(url: string, repository: Repository) {
  const escapedOwner = escapeRegExp(repository.owner);
  const escapedName = escapeRegExp(repository.name);
  return new RegExp(`^https://github\\.com/${escapedOwner}/${escapedName}/pull/\\d+$`, "i").test(url);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function clipReason(reason: string) {
  return reason.slice(0, PUBLICATION_REASON_MAX_LENGTH);
}

function clipReport(report: string) {
  const prefix = Buffer.from(report).subarray(0, PUBLICATION_REPORT_MAX_BYTES);
  const safePrefix = new TextDecoder("utf-8").decode(prefix);
  if (Buffer.byteLength(report) <= PUBLICATION_REPORT_MAX_BYTES) return safePrefix;
  return `${safePrefix}${REPORT_TRUNCATION_MARKER}`;
}

function emptyFields() {
  return { commits: [] as string[], leftOut: [] as string[] };
}
