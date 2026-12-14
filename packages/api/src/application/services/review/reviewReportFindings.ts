import { markdownHeadings, normalizeHeadingTitle, sectionAt, sectionEnd, type MarkdownHeading } from "./markdownSections";

export type ReviewFindingSeverity = "blocking" | "important" | "minor";
export type ReviewFinding = { id: string; severity: ReviewFindingSeverity; title: string; where: string | null; problem: string | null; fix: string | null };
type FieldKey = "where" | "problem" | "fix";

const FINDINGS_TITLE_PREFIX = "achados";
const TASK_REFERENCE_SEPARATOR = String.raw`(?=\s+[—–-]\s+|:\s)`;
const FINDING_HEADING = new RegExp(String.raw`^([BIM]-\d+)\s*\((Bloqueante|Importante|Menor)[^)]*\)(?:\s*·.*?${TASK_REFERENCE_SEPARATOR})?\s*[:—–-]\s*(.+)$`, "i");
const FIELD_LINE = /^[-*]\s+\*\*([^*]+?):?\*\*:?\s?(.*)$/;
const TOP_LEVEL_ITEM = /^[-*]\s/;
const NESTED_INDENT = /^ {1,4}/;
const SEVERITY_BY_LABEL: Record<string, ReviewFindingSeverity> = { bloqueante: "blocking", importante: "important", menor: "minor" };
const SEVERITY_ORDER: ReviewFindingSeverity[] = ["blocking", "important", "minor"];
const FIELD_BY_LABEL: Record<string, FieldKey> = { onde: "where", problema: "problem", "correcao esperada": "fix" };

export function reviewFindings(markdown: string): ReviewFinding[] {
  const headings = markdownHeadings(markdown);
  const sectionIndexes = headings.flatMap((heading, index) => heading.title.startsWith(FINDINGS_TITLE_PREFIX) ? [index] : []);
  const sections = sectionIndexes.map((sectionIndex) => findingsInSection({ markdown, headings, sectionIndex }));
  const findings = sections.find((section) => section.length > 0) ?? [];
  return findings.sort((left, right) => SEVERITY_ORDER.indexOf(left.severity) - SEVERITY_ORDER.indexOf(right.severity));
}

function findingsInSection({ markdown, headings, sectionIndex }: { markdown: string; headings: MarkdownHeading[]; sectionIndex: number }): ReviewFinding[] {
  const limit = sectionEnd(markdown, headings, sectionIndex);
  return headings.flatMap((heading, index) => {
    if (index <= sectionIndex || heading.start >= limit) return [];
    const finding = findingOf(heading, sectionAt(markdown, headings, index));
    return finding ? [finding] : [];
  });
}

function findingOf(heading: MarkdownHeading, body: string | null): ReviewFinding | null {
  const match = FINDING_HEADING.exec(heading.raw.trim());
  if (!match) return null;
  const fields = findingFields(body ?? "");
  return { id: match[1]!.toUpperCase(), severity: SEVERITY_BY_LABEL[match[2]!.toLowerCase()]!, title: match[3]!.trim(), where: fields.where ?? null, problem: fields.problem ?? null, fix: fields.fix ?? null };
}

function findingFields(body: string): Partial<Record<FieldKey, string>> {
  const lines: Partial<Record<FieldKey, string[]>> = {};
  let current: string[] | null = null;
  for (const line of body.split(/\r?\n/)) {
    const field = FIELD_LINE.exec(line);
    if (field) {
      const key = FIELD_BY_LABEL[normalizeHeadingTitle(field[1]!)];
      current = key ? (lines[key] = [field[2]!]) : null;
    } else if (TOP_LEVEL_ITEM.test(line)) current = null;
    else current?.push(line.replace(NESTED_INDENT, ""));
  }
  return Object.fromEntries(Object.entries(lines).flatMap(([key, value]) => {
    const text = value.join("\n").trim();
    return text ? [[key, text]] : [];
  }));
}
