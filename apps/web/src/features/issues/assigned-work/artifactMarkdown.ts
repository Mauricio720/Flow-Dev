import { Marked } from "marked";
import { escapeHtml, safeMarkdownRenderer, wrapTables } from "./markdownRenderers";

const markdown = new Marked({
  gfm: true,
  renderer: {
    ...safeMarkdownRenderer,
    image({ text }) {
      return escapeHtml(text);
    },
  },
});

const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

export function splitFrontmatter(source: string): { meta: string | null; body: string } {
  const match = FRONTMATTER_PATTERN.exec(source);
  return match ? { meta: match[1] ?? "", body: source.slice(match[0].length) } : { meta: null, body: source };
}

export function renderArtifactMarkdown(source: string): string {
  return wrapTables(markdown.parse(source, { async: false }));
}
