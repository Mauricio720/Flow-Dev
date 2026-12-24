export type SourceRange = { start: number; end: number };
export type SourcePart = { text: string; marked: boolean };
export type SourceLine = { number: number; parts: SourcePart[] };

function partsOf(line: string, offset: number, range: SourceRange | null): SourcePart[] {
  if (!range) return [{ text: line, marked: false }];
  const from = Math.min(Math.max(range.start - offset, 0), line.length);
  const to = Math.min(Math.max(range.end - offset, 0), line.length);
  const parts = [{ text: line.slice(0, from), marked: false }, { text: line.slice(from, to), marked: true }, { text: line.slice(to), marked: false }];
  return parts.filter((part) => part.text.length > 0);
}

export function sourceLines(text: string, range: SourceRange | null): SourceLine[] {
  let offset = 0;
  return text.split("\n").map((line, index) => {
    const parts = partsOf(line, offset, range);
    offset += line.length + 1;
    return { number: index + 1, parts };
  });
}
