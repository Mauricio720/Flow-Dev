type QaReportSummary = { overview: string | null; operatorActions: string | null };
type Heading = { level: number; title: string; start: number; end: number };

function normalizeTitle(title: string): string {
  return title.replace(/^#+\s*/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function headings(markdown: string): Heading[] {
  const found: Heading[] = [];
  const expression = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/gm;
  for (const match of markdown.matchAll(expression)) {
    found.push({ level: match[1]!.length, title: normalizeTitle(match[2]!), start: match.index!, end: match.index! + match[0].length });
  }
  return found;
}

function section(markdown: string, allHeadings: Heading[], title: string): string | null {
  const index = allHeadings.findIndex((heading) => heading.title === title);
  if (index < 0) return null;
  const current = allHeadings[index]!;
  const next = allHeadings.slice(index + 1).find((heading) => heading.level <= current.level);
  const content = markdown.slice(current.end, next?.start ?? markdown.length).trim();
  return content || null;
}

export function reportSummary(markdown: string): QaReportSummary {
  const allHeadings = headings(markdown);
  return {
    overview: section(markdown, allHeadings, "resumo"),
    operatorActions: section(markdown, allHeadings, "o que depende de voce"),
  };
}
