const FENCE = "```";
const SECTION_PREFIX = "## ";
const PART_PREFIX = "### ";

export type ReportSections = Map<string, string>;

function headingOf(line: string, prefix: string) {
  return line.startsWith(prefix) ? line.slice(prefix.length).trim() : null;
}

function splitByPrefix(markdown: string, prefix: string): ReportSections {
  const sections: ReportSections = new Map();
  let title: string | null = null;
  let inFence = false;
  let lines: string[] = [];
  const close = () => { if (title !== null) sections.set(title, lines.join("\n").trim()); };
  for (const line of markdown.replace(/\r/g, "").split("\n")) {
    if (line.trimStart().startsWith(FENCE)) inFence = !inFence;
    const heading = inFence ? null : headingOf(line, prefix);
    if (heading === null) { lines.push(line); continue; }
    close();
    title = heading;
    lines = [];
  }
  close();
  return sections;
}

export const reportSections = (content: string) => splitByPrefix(content, SECTION_PREFIX);
export const reportParts = (production: string) => splitByPrefix(production, PART_PREFIX);
