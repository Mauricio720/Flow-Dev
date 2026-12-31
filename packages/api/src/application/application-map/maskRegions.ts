export const REMOVED_SECRET = "[segredo removido]";
export type Region = { start: number; end: number };

export function maskRegions(text: string, regions: Region[]) {
  let cursor = 0;
  let masked = "";
  for (const { start, end } of [...regions].sort((left, right) => left.start - right.start)) {
    if (end <= cursor) continue;
    const from = Math.max(start, cursor);
    masked += text.slice(cursor, from) + text.slice(from, end).replace(/[^\r\n]+/gu, REMOVED_SECRET);
    cursor = end;
  }
  return masked + text.slice(cursor);
}

export function lineEnd(text: string, from: number) {
  const found = text.indexOf("\n", from);
  return found === -1 ? text.length : found;
}
