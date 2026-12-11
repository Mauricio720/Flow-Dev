import { Marked, type RendererObject, type Tokens } from "marked";
import { escapeAgentHtml, safeTelegramHref } from "./agentTextEscape";
import { renderTextList } from "./agentTextList";

export function toTelegramHtml(markdown: string): string {
  const renderer: RendererObject = {
    html({ text }: Tokens.HTML | Tokens.Tag) { return escapeAgentHtml(text); },
    heading({ tokens }: Tokens.Heading) { return `<b>${this.parser.parseInline(tokens)}</b>\n`; },
    strong({ tokens }: Tokens.Strong) { return `<b>${this.parser.parseInline(tokens)}</b>`; },
    em({ tokens }: Tokens.Em) { return `<i>${this.parser.parseInline(tokens)}</i>`; },
    del({ tokens }: Tokens.Del) { return `<s>${this.parser.parseInline(tokens)}</s>`; },
    codespan({ text }: Tokens.Codespan) { return `<code>${escapeAgentHtml(text)}</code>`; },
    code({ text }: Tokens.Code) { return `<pre>${escapeAgentHtml(text)}</pre>\n`; },
    blockquote({ tokens }: Tokens.Blockquote) { return `<blockquote>${this.parser.parse(tokens).trim()}</blockquote>\n`; },
    paragraph({ tokens }: Tokens.Paragraph) { return `${this.parser.parseInline(tokens)}\n`; },
    br() { return "\n"; },
    hr() { return "\n"; },
    list(token: Tokens.List) { return renderTextList(token, this.parser.parse.bind(this.parser)); },
    table(token: Tokens.Table) { return `<pre>${escapeAgentHtml(token.raw)}</pre>\n`; },
    image({ text }: Tokens.Image) { return escapeAgentHtml(text); },
    link({ href, tokens }: Tokens.Link) {
      const text = this.parser.parseInline(tokens);
      const safeHref = safeTelegramHref(href);
      return safeHref ? `<a href="${escapeAgentHtml(safeHref)}">${text}</a>` : text;
    },
    text(token: Tokens.Text | Tokens.Escape) { return "tokens" in token && token.tokens ? this.parser.parseInline(token.tokens) : escapeAgentHtml(token.text); },
  };
  const html = new Marked({ renderer }).parse(markdown, { async: false });
  return html.trim();
}

export function telegramVisibleLength(html: string): number {
  return html.replace(/<[^>]*>/g, "").replace(/&(?:#\d+|#x[\da-f]+|[a-z][\da-z]+);/gi, "x").length;
}
