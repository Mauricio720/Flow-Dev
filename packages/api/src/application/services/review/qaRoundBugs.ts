import { parseBugDocument } from "./qaBugDocument";

export type QaBugBrief = { id: string; title: string; impact: string | null; status: string | null; available: boolean };
type BugVersion = { path: string; markdown: string };

export function qaRoundBugs(ids: string[], versions: BugVersion[]): QaBugBrief[] {
  const documents = new Map(versions.map((version) => [version.path, version.markdown]));
  return ids.map((id) => briefFor(id, documents.get(`docs/qa/bugs/${id}.md`)));
}

function briefFor(id: string, markdown: string | undefined): QaBugBrief {
  if (markdown === undefined) return { id, title: id, impact: null, status: null, available: false };
  const document = parseBugDocument(markdown);
  return { id, title: document.title ?? id, impact: document.impact, status: document.status, available: true };
}
