import { markdownHeadings, sectionTitled } from "./markdownSections";

type QaReportSummary = { overview: string | null; operatorActions: string | null };

export function reportSummary(markdown: string): QaReportSummary {
  const headings = markdownHeadings(markdown);
  return {
    overview: sectionTitled(markdown, headings, "resumo"),
    operatorActions: sectionTitled(markdown, headings, "o que depende de voce"),
  };
}
