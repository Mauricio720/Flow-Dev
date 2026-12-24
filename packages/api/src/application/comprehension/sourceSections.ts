import { marked } from "marked";
import type { SourceFile } from "./comprehensionSource";
import type { UncoveredSection } from "./experienceReport";

export function sourceSections(files: SourceFile[]): UncoveredSection[] {
  return files.flatMap((file) => sectionsIn(file));
}

function sectionsIn(file: SourceFile): UncoveredSection[] {
  const tokens = marked.lexer(file.text);
  const headings = tokens.flatMap((token) => token.type === "heading" && token.depth <= 3 ? [{ heading: token.text, raw: token.raw }] : []);
  const result: UncoveredSection[] = [];
  const firstHeading = headings[0];
  const firstOffset = firstHeading ? file.text.indexOf(firstHeading.raw) : file.text.length;
  if (firstOffset > 0 && file.text.slice(0, firstOffset).trim()) result.push({ path: file.path, heading: "(arquivo)", start: 0, end: firstOffset });
  let cursor = firstOffset;
  headings.forEach((heading, index) => {
    const start = file.text.indexOf(heading.raw, cursor);
    const next = headings[index + 1];
    const end = next ? file.text.indexOf(next.raw, start + heading.raw.length) : file.text.length;
    if (start >= 0 && end >= 0 && file.text.slice(start + heading.raw.length, end).trim()) result.push({ path: file.path, heading: heading.heading, start, end });
    cursor = start + heading.raw.length;
  });
  return result;
}
