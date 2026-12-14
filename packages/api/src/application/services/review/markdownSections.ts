export type MarkdownHeading = { level: number; raw: string; title: string; start: number; end: number };

export function normalizeHeadingTitle(title: string): string {
  return title.replace(/^#+\s*/, "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export function markdownHeadings(markdown: string): MarkdownHeading[] {
  const found: MarkdownHeading[] = [];
  const expression = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/gm;
  for (const match of markdown.matchAll(expression)) {
    found.push({ level: match[1]!.length, raw: match[2]!, title: normalizeHeadingTitle(match[2]!), start: match.index!, end: match.index! + match[0].length });
  }
  return found;
}

export function sectionEnd(markdown: string, headings: MarkdownHeading[], index: number): number {
  const current = headings[index]!;
  const next = headings.slice(index + 1).find((heading) => heading.level <= current.level);
  return next?.start ?? markdown.length;
}

export function sectionAt(markdown: string, headings: MarkdownHeading[], index: number): string | null {
  if (index < 0) return null;
  const content = markdown.slice(headings[index]!.end, sectionEnd(markdown, headings, index)).trim();
  return content || null;
}

export function sectionTitled(markdown: string, headings: MarkdownHeading[], title: string): string | null {
  return sectionAt(markdown, headings, headings.findIndex((heading) => heading.title === title));
}
