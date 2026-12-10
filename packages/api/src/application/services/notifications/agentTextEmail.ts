import { Marked, type RendererObject, type Token, type Tokens } from "marked";
import { escapeAgentHtml } from "./agentTextEscape";

const EMAIL_LINK_PATTERN = /^(https?:\/\/|mailto:)/i;

export function toEmailHtml(markdown: string): string {
  const renderer: RendererObject = {
    html({ text }: Tokens.HTML | Tokens.Tag) { return escapeAgentHtml(text); },
    heading({ tokens, depth }: Tokens.Heading) { return `<h${depth}>${this.parser.parseInline(tokens)}</h${depth}>\n`; },
    paragraph({ tokens }: Tokens.Paragraph) { return `<p>${this.parser.parseInline(tokens)}</p>\n`; },
    strong({ tokens }: Tokens.Strong) { return `<strong>${this.parser.parseInline(tokens)}</strong>`; },
    em({ tokens }: Tokens.Em) { return `<em>${this.parser.parseInline(tokens)}</em>`; },
    del({ tokens }: Tokens.Del) { return `<del>${this.parser.parseInline(tokens)}</del>`; },
    codespan({ text }: Tokens.Codespan) { return `<code>${escapeAgentHtml(text)}</code>`; },
    code({ text }: Tokens.Code) { return `<pre><code>${escapeAgentHtml(text)}</code></pre>\n`; },
    blockquote({ tokens }: Tokens.Blockquote) { return `<blockquote>${this.parser.parse(tokens).trim()}</blockquote>\n`; },
    list(token: Tokens.List) { return renderList(token, (block) => this.parser.parse([block], false)); },
    link({ href, tokens }: Tokens.Link) {
      const text = this.parser.parseInline(tokens);
      const normalized = href.trim();
      return EMAIL_LINK_PATTERN.test(normalized) ? `<a href="${escapeAgentHtml(normalized)}">${text}</a>` : text;
    },
    image({ text }: Tokens.Image) { return escapeAgentHtml(text); },
    br() { return "<br>"; },
    table(token: Tokens.Table) { return `<pre>${escapeAgentHtml(token.raw)}</pre>\n`; },
    text(token: Tokens.Text | Tokens.Escape) { return "tokens" in token && token.tokens ? this.parser.parseInline(token.tokens) : escapeAgentHtml(token.text); },
  };
  return new Marked({ renderer }).parse(markdown, { async: false }).trim();
}
function renderList(token: Tokens.List, parse: (block: Token) => string): string {
  const tag = token.ordered ? "ol" : "ul";
  const start = token.ordered && token.start !== 1 ? ` start="${token.start}"` : "";
  const items = token.items.map((item) => `<li>${renderListItem(item, parse)}</li>`).join("");
  return `<${tag}${start}>${items}</${tag}>\n`;
}

function renderListItem({ tokens, loose }: Tokens.ListItem, parse: (block: Token) => string) {
  return tokens.map((block) => (loose && block.type === "text" ? `<p>${parse(block).trim()}</p>` : parse(block).trim())).join("");
}
