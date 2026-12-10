const BUG_ID = /\bBUG-\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*\b/g;

export function citedBugIds(markdown: string): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const match of markdown.matchAll(BUG_ID)) {
    const id = match[0];
    if (seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids;
}
