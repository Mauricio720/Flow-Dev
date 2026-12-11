import { Marked, type RendererObject, type Tokens } from "marked";
import { renderTextList } from "./agentTextList";

export function toPlainText(markdown: string): string {
  const renderer: RendererObject = {
    html({ text }: Tokens.HTML | Tokens.Tag) { return text; },
    heading({ tokens }: Tokens.Heading) { return `${this.parser.parseInline(tokens)}\n`; },
    paragraph({ tokens }: Tokens.Paragraph) { return `${this.parser.parseInline(tokens)}\n`; },
    strong({ tokens }: Tokens.Strong) { return this.parser.parseInline(tokens); },
    em({ tokens }: Tokens.Em) { return this.parser.parseInline(tokens); },
    del({ tokens }: Tokens.Del) { return this.parser.parseInline(tokens); },
    codespan({ text }: Tokens.Codespan) { return text; },
    code({ text }: Tokens.Code) { return `${text}\n`; },
    blockquote({ tokens }: Tokens.Blockquote) { return `${this.parser.parse(tokens).trim()}\n`; },
    list(token: Tokens.List) { return renderTextList(token, this.parser.parse.bind(this.parser)); },
    link({ tokens }: Tokens.Link) { return this.parser.parseInline(tokens); },
    image({ text }: Tokens.Image) { return text; },
    br() { return "\n"; },
    table(token: Tokens.Table) { return `${token.raw}\n`; },
    text(token: Tokens.Text | Tokens.Escape) { return "tokens" in token && token.tokens ? this.parser.parseInline(token.tokens) : token.text; },
  };
  return new Marked({ renderer }).parse(markdown, { async: false }).trim();
}
