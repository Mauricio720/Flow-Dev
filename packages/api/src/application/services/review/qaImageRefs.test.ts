import { describe, expect, it } from "vitest";
import { imageRefsFromSources, qaImageRefs } from "./qaImageRefs";

const REPORT = "docs/qa/reports/ciclo.md";

describe("qaImageRefs", () => {
  it("V-07a resolves paths beside the report and deduplicates equivalent references in first-use order", () => {
    expect(qaImageRefs({ reportPath: REPORT, markdown: "![primeira](../evidence/a.png) ![repetida](../evidence/./a.png) ![segunda](./b.webp)" })).toEqual([
      { sourcePath: "docs/qa/evidence/a.png", alt: "primeira", failure: null },
      { sourcePath: "docs/qa/reports/b.webp", alt: "segunda", failure: null },
    ]);
  });

  it("V-07b ignores HTTP images and marks absolute or escaping paths outside", () => {
    expect(qaImageRefs({ reportPath: REPORT, markdown: "![externa](https://example.test/a.png) ![absoluta](/etc/a.png) ![escapa](../../../../etc/a.png)" })).toEqual([
      { sourcePath: "/etc/a.png", alt: "absoluta", failure: "outside" },
      { sourcePath: "../etc/a.png", alt: "escapa", failure: "outside" },
    ]);
  });

  it("V-07c assigns the 40 unique references in report order and marks later ones limit", () => {
    const markdown = Array.from({ length: 45 }, (_unused, index) => `![${index}](evidence/${index}.png)`).join(" ");
    const refs = qaImageRefs({ reportPath: REPORT, markdown: `${markdown} ![duplicate](evidence/0.png)` });
    expect(refs).toHaveLength(45);
    expect(refs.slice(0, 40).every((ref) => ref.failure === null)).toBe(true);
    expect(refs.slice(40).map((ref) => ref.failure)).toEqual(["limit", "limit", "limit", "limit", "limit"]);
    expect(refs[0]).toMatchObject({ sourcePath: "docs/qa/reports/evidence/0.png", alt: "0" });
  });
});

describe("imageRefsFromSources", () => {
  it("V-05d reads bugs before the report, resolves each path, and keeps a shared image once", () => {
    expect(imageRefsFromSources([
      { path: "docs/qa/bugs/BUG-20261130-a.md", markdown: "![bug](../evidence/shared.png) ![other](../evidence/bug.png)" },
      { path: "docs/qa/bugs/BUG-20261130-b.md", markdown: "![second bug](../evidence/second.png)" },
      { path: "docs/qa/reports/cycle.md", markdown: "![report](../evidence/shared.png) ![report second](../evidence/report.png)" },
    ])).toEqual([
      { sourcePath: "docs/qa/evidence/shared.png", alt: "bug", failure: null },
      { sourcePath: "docs/qa/evidence/bug.png", alt: "other", failure: null },
      { sourcePath: "docs/qa/evidence/second.png", alt: "second bug", failure: null },
      { sourcePath: "docs/qa/evidence/report.png", alt: "report second", failure: null },
    ]);
  });
});
