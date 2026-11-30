import { describe, expect, it } from "vitest";
import { renderArtifactMarkdown } from "./artifactMarkdown";
import type { QaImageView } from "./qaContract";
import { renderQaMarkdown, type QaSegment } from "./qaMarkdown";

const REPORT_PATH = "docs/qa/reports/2026-11-29-login-rodada-1.md";
const IMAGE_ID = "00000000-0000-4000-8000-0000000000a1";
const OTHER_ROUND_ID = "00000000-0000-4000-8000-0000000000b2";
const STORED: QaImageView = { sourcePath: "docs/qa/evidence/login.png", imageId: IMAGE_ID, failure: null };

const htmlOf = (segments: QaSegment[]) => segments.map((segment) => (segment.kind === "html" ? segment.html : "")).join("");
const render = (source: string, images: QaImageView[] = [STORED], round = 1) => htmlOf(renderQaMarkdown({ source, reportPath: REPORT_PATH, round, images }));

describe("renderQaMarkdown images", () => {
  it("V-09e puts a lazy img with the round image route where the report cites it, reusing the same src", () => {
    const html = render("Antes\n\n![Tela de login](../evidence/login.png)\n\nDepois ![de novo](../evidence/./login.png)");
    expect(html).toContain(`<img src="/api/qa-images/${IMAGE_ID}" alt="Tela de login" loading="lazy">`);
    expect(html).toContain(`<img src="/api/qa-images/${IMAGE_ID}" alt="de novo" loading="lazy">`);
    expect(html.indexOf("Antes")).toBeLessThan(html.indexOf("<img"));
    expect(html.indexOf("<img")).toBeLessThan(html.indexOf("Depois"));
  });

  it.each([
    ["outside", "fora do trabalho"],
    ["not_found", "arquivo não encontrado"],
    ["not_image", "não é uma imagem"],
    ["too_large", "maior que 5 MB"],
    ["limit", "limite de 40 imagens por rodada"],
  ] as const)("V-09f shows the alt and the exact reason for a %s image without a src", (failure, reason) => {
    const html = render("![Falhou](../evidence/login.png)", [{ ...STORED, imageId: "", failure }]);
    expect(html).toContain(`Falhou · Imagem não disponível: ${reason}`);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("src=");
  });

  it("V-09f shows only the alt for an external image and names empty alts by position and round", () => {
    const html = render("![](https://exemplo.com/a.png) e ![](../evidence/login.png)", [STORED], 3);
    expect(html).toContain("Captura 1 da rodada 3");
    expect(html).not.toContain("exemplo.com");
    expect(html).toContain('alt="Captura 2 da rodada 3"');
  });

  it("V-09g never gives a src to an image outside the round map", () => {
    const html = render("![alheia](../evidence/outra.png) ![abs](/api/qa-images/" + OTHER_ROUND_ID + ")", [STORED]);
    expect(html).not.toContain("<img");
    expect(html).not.toContain(OTHER_ROUND_ID);
    expect(html).toContain("alheia");
  });

  it("V-09g escapes raw HTML, drops forbidden links and keeps allowed ones", () => {
    const html = render("<script>alert(1)</script>\n\n[a](javascript:alert(1)) [b](data:text/html;base64,AA) [c](https://exemplo.com) [d](mailto:a@b.co) [e](#topo)");
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("data:text");
    expect(html).toContain('href="https://exemplo.com"');
    expect(html).toContain('href="mailto:a@b.co"');
    expect(html).toContain('href="#topo"');
  });

  it("V-09g escapes an alt that tries to break out of the attribute", () => {
    const html = render('![x" onerror="alert(1)](../evidence/login.png)');
    expect(html).not.toContain('onerror="');
    expect(html).toContain("alt=");
  });
});

describe("renderQaMarkdown whole documents", () => {
  it("V-09h renders a report without captures in full and without any warning", () => {
    const html = render("# Relatório\n\n- um\n- dois\n\n| a | b |\n|---|---|\n| 1 | 2 |\n");
    expect(html).toMatch(/<h3>Relatório<\/h3>/);
    expect(html).toContain("<li>dois</li>");
    expect(html).toContain('<div class="md-table-scroll"><table>');
    expect(html).not.toContain("Imagem não disponível");
  });

  it("V-09h leaves the Artifacts renderer showing images as alt text only", () => {
    const html = renderArtifactMarkdown("![Tela de login](../evidence/login.png)");
    expect(html).not.toContain("<img");
    expect(html).toContain("Tela de login");
  });

  it("splits mermaid blocks into their own segments and keeps the other code blocks as html", () => {
    const segments = renderQaMarkdown({ source: "Antes\n\n```mermaid\nflowchart TD\n  A --> B\n```\n\n```ts\nconst a = 1;\n```", reportPath: REPORT_PATH, round: 1, images: [] });
    expect(segments.map((segment) => segment.kind)).toEqual(["html", "mermaid", "html"]);
    expect(segments[1]).toEqual({ kind: "mermaid", code: "flowchart TD\n  A --> B" });
    expect(htmlOf(segments)).toContain("<pre>");
  });
});
