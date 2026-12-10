import { describe, expect, it } from "vitest";
import { telegramVisibleLength, toTelegramHtml } from "./agentTextTelegram";

const NESTED_AND_LOOSE_LIST = "- **Onde:**\n  - `a.ts:1`\n  - `b.ts:2`\n\n- item solto\n\n- outro";
const FORMATTED_ITEM = "- **CSV** — `x` [y](https://a.b) [z](javascript:alert(1)) <script>alert(1)</script>";

describe("toTelegramHtml", () => {
  it("renders nested and loose lists with each subitem on its own indented line", () => {
    expect(toTelegramHtml(NESTED_AND_LOOSE_LIST)).toBe("• <b>Onde:</b>\n  • <code>a.ts:1</code>\n  • <code>b.ts:2</code>\n• item solto\n• outro");
    expect(toTelegramHtml("1. um\n   1. dentro\n2. dois")).toBe("1. um\n  1. dentro\n2. dois");
  });

  it("renders inline formatting inside list items and keeps agent HTML escaped", () => {
    expect(toTelegramHtml(FORMATTED_ITEM)).toBe('• <b>CSV</b> — <code>x</code> <a href="https://a.b">y</a> z &lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it("renders supported Markdown blocks and inline formatting", () => {
    const markdown = "# Título\n\n**n** *i* ~~s~~ `HEAD`\n\n```ts\nconst x = 1;\n```\n\n> citação\n\n- a\n- b\n\n1. um\n2. dois\n\n| A | B |\n| - | - |\n| x | y |\n\n![alt](x.png)";
    const html = toTelegramHtml(markdown);
    expect(html).toContain("<b>Título</b>");
    expect(html).toContain("<b>n</b>");
    expect(html).toContain("<i>i</i>");
    expect(html).toContain("<s>s</s>");
    expect(html).toContain("<code>HEAD</code>");
    expect(html).toContain("<pre>const x = 1;</pre>");
    expect(html).toContain("<blockquote>citação</blockquote>");
    expect(html).toContain("• a\n• b");
    expect(html).toContain("1. um\n2. dois");
    expect(html).toContain("<pre>| A | B |\n| - | - |\n| x | y |\n\n</pre>");
    expect(html).toContain("alt");
    expect(html).not.toMatch(/(?:^|\n)[#>] |\*\*/);
  });

  it("closes code blocks and emphasis cut in the middle", () => {
    const codeHtml = toTelegramHtml("```ts\nconst x = 1;");
    const boldHtml = toTelegramHtml("**negr");
    expect(codeHtml).toContain("<pre>const x = 1;</pre>");
    expect(codeHtml.match(/<pre>/g)?.length).toBe(codeHtml.match(/<\/pre>/g)?.length);
    expect(boldHtml.match(/<b>/g)?.length ?? 0).toBe(boldHtml.match(/<\/b>/g)?.length ?? 0);
  });

  it("escapes raw HTML and rejects unsafe link protocols", () => {
    const html = toTelegramHtml("<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n[y](https://a.b)");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("x");
    expect(html).not.toContain("href=\"javascript:");
    expect(html).toContain('<a href="https://a.b">y</a>');
  });
});

describe("telegramVisibleLength", () => {
  it("counts visible characters and treats an entity as one character", () => {
    expect(telegramVisibleLength("<b>a&amp;b</b>")).toBe(3);
  });
});
