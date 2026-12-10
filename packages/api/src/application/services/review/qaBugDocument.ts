export type QaBugDocument = {
  title: string | null;
  impact: string | null;
  status: string | null;
  persona: string | null;
  journeyStep: string | null;
  details: { summary: string | null; reproduction: string | null; expected: string | null; actual: string | null };
  images: { alt: string; path: string }[];
};

type MarkdownHeading = { level: number; title: string; start: number; end: number };
const IMAGE_LINK = /!\[([^\]]*)\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+["'][^"']*["'])?\s*\)/g;

function headings(markdown: string): MarkdownHeading[] {
  const result: MarkdownHeading[] = [];
  for (const match of markdown.matchAll(/^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/gm)) {
    result.push({ level: match[1]!.length, title: match[2]!.toLowerCase(), start: match.index!, end: match.index! + match[0].length });
  }
  return result;
}

function section(markdown: string, all: MarkdownHeading[], title: string): string | null {
  const index = all.findIndex((heading) => heading.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "") === title);
  if (index < 0) return null;
  const current = all[index]!;
  const next = all.slice(index + 1).find((heading) => heading.level <= current.level);
  return markdown.slice(current.end, next?.start ?? markdown.length).trim() || null;
}

function field(markdown: string, label: string): string | null {
  const expression = new RegExp(`^\\s*-\\s+\\*\\*${label}:\\*\\*\\s*(.+?)\\s*$`, "im");
  return markdown.match(expression)?.[1]?.trim() ?? null;
}

function titleOf(markdown: string): string | null {
  const title = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim();
  return title?.replace(/^BUG-\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*:\s*/, "") ?? null;
}

function reproductionSteps(reproduction: string | null): string | null {
  if (!reproduction) return null;
  const steps = reproduction.split("\n").filter((line) => /^\s*\d+\.\s+/.test(line));
  return steps.length ? steps.join("\n").trim() : null;
}

function detailValue(reproduction: string | null, label: "Expected" | "Actual"): string | null {
  if (!reproduction) return null;
  const expression = new RegExp(`^\\s*\\*\\*${label}:\\*\\*\\s*(.+?)\\s*$`, "im");
  return reproduction.match(expression)?.[1]?.trim() ?? null;
}

function evidenceImages(evidence: string | null): { alt: string; path: string }[] {
  if (!evidence) return [];
  return Array.from(evidence.matchAll(IMAGE_LINK), (match) => ({ alt: match[1] ?? "", path: match[2] ?? match[3] ?? "" }));
}

export function parseBugDocument(markdown: string): QaBugDocument {
  const allHeadings = headings(markdown);
  const reproduction = section(markdown, allHeadings, "reproduction");
  return {
    title: titleOf(markdown),
    impact: field(markdown, "Impact \\(user-side\\)"),
    status: field(markdown, "Status"),
    persona: field(markdown, "Persona Affected"),
    journeyStep: field(markdown, "Journey Step"),
    details: {
      summary: section(markdown, allHeadings, "summary"),
      reproduction: reproductionSteps(reproduction),
      expected: detailValue(reproduction, "Expected"),
      actual: detailValue(reproduction, "Actual"),
    },
    images: evidenceImages(section(markdown, allHeadings, "evidence")),
  };
}
