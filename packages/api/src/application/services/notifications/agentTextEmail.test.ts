import { describe, expect, it } from "vitest";
import { toEmailHtml } from "./agentTextEmail";
import { toPlainText } from "./agentTextPlain";
import { splitAgentText } from "./agentTextSplit";

const NESTED_AND_LOOSE_LIST = "- **Onde:**\n  - `a.ts:1`\n  - `b.ts:2`\n\n- item solto\n\n- outro";
const FORMATTED_ITEM = "- **CSV** — `x` [y](https://a.b) [z](javascript:alert(1)) <script>alert(1)</script>";

describe("toEmailHtml", () => {
  it("renders nested and loose lists inside their items", () => {
    expect(toEmailHtml(NESTED_AND_LOOSE_LIST)).toBe("<ul><li><p><strong>Onde:</strong></p><ul><li><code>a.ts:1</code></li><li><code>b.ts:2</code></li></ul></li><li><p>item solto</p></li><li><p>outro</p></li></ul>");
  });

  it("renders inline formatting inside list items and keeps agent HTML escaped", () => {
    expect(toEmailHtml(FORMATTED_ITEM)).toBe('<ul><li><strong>CSV</strong> — <code>x</code> <a href="https://a.b">y</a> z &lt;script&gt;alert(1)&lt;/script&gt;</li></ul>');
    expect(toEmailHtml("- a & b")).toBe("<ul><li>a &amp; b</li></ul>");
  });

  it("renders block structure and permits only safe link protocols", () => {
    const html = toEmailHtml("# Relatório\n\nTexto.\n\n- item\n\n> citação\n\n<script>alert(1)</script>\n\n[ruim](javascript:alert(1)) [e-mail](mailto:x@y.z)");
    expect(html).toContain("<h1>Relatório</h1>");
    expect(html).toContain("<p>Texto.</p>");
    expect(html).toContain("<ul><li>item</li></ul>");
    expect(html).toContain("<blockquote><p>citação</p></blockquote>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("ruim");
    expect(html).not.toContain("href=\"javascript:");
    expect(html).toContain('<a href="mailto:x@y.z">e-mail</a>');
  });
});

describe("toPlainText", () => {
  it("renders nested and loose lists without Markdown markers", () => {
    expect(toPlainText(NESTED_AND_LOOSE_LIST)).toBe("• Onde:\n  • a.ts:1\n  • b.ts:2\n• item solto\n• outro");
    expect(toPlainText(FORMATTED_ITEM)).toBe("• CSV — x y z <script>alert(1)</script>");
  });

  it("removes Markdown markers while preserving report text and line breaks", () => {
    const raw = "---\ntitle: \"Revisão de conformidade 002\"\nverdict: APROVADO COM RESSALVAS\n---\n# Revisão de conformidade 002\n\n**Veredito**\n\n> Resultado\n\nTexto final.";
    const plain = toPlainText(splitAgentText(raw).body);
    expect(plain).toBe("Revisão de conformidade 002\nVeredito\nResultado\nTexto final.");
    expect(plain).not.toMatch(/[#>*]/);
  });
});
