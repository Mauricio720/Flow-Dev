import { markdownHeadings, sectionAt, sectionTitled } from "./markdownSections";
import { reviewFindings, type ReviewFinding } from "./reviewReportFindings";

export type ReviewPendingKind = "operator" | "spec";
export type ReviewReportSummary = { reason: string | null; findings: ReviewFinding[]; pending: { kind: ReviewPendingKind; markdown: string } | null };

const VERDICT_TITLE_PREFIX = "veredito";
const OPERATOR_TITLE = "o que depende de voce";
const SPEC_TITLE = "atualizacoes de spec a discutir";
const TABLE_LINE = /^\s*\|/;

export const EMPTY_REVIEW_SUMMARY: ReviewReportSummary = { reason: null, findings: [], pending: null };

export function reviewReportSummary(markdown: string): ReviewReportSummary {
  const headings = markdownHeadings(markdown);
  return { reason: verdictReason(markdown, headings), findings: reviewFindings(markdown), pending: pendingSection(markdown, headings) };
}

function verdictReason(markdown: string, headings: ReturnType<typeof markdownHeadings>): string | null {
  const section = sectionAt(markdown, headings, headings.findIndex((heading) => heading.title.startsWith(VERDICT_TITLE_PREFIX)));
  const reason = section?.split(/\r?\n/).filter((line) => !TABLE_LINE.test(line)).join("\n").trim();
  return reason || null;
}

function pendingSection(markdown: string, headings: ReturnType<typeof markdownHeadings>): ReviewReportSummary["pending"] {
  const operator = sectionTitled(markdown, headings, OPERATOR_TITLE);
  if (operator) return { kind: "operator", markdown: operator };
  const spec = sectionTitled(markdown, headings, SPEC_TITLE);
  return spec ? { kind: "spec", markdown: spec } : null;
}
