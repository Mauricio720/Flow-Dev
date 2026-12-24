import { describe, expect, it } from "vitest";
import type { ExperienceContent, Unit } from "./experienceContent";
import { sourceSections } from "./sourceSections";
import { verifyExperience } from "./verifyExperience";

const source = { path: "guide.md", text: "# Start\nA rule.\n\n## Next\nA second rule.\n\n## Uncovered\nNo evidence here.\n" };
const unit = (id: string, role: string | null, excerpt: string): Unit => ({ id, role, statement: excerpt, kind: "rule", force: null, conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "guide.md", excerpt }] });
const content = (units: Unit[]): ExperienceContent => ({ version: 1, units, blocks: units.length ? [{ id: "summary", depth: "overview", title: "Summary", unitIds: units.map((item) => item.id), type: "text", body: "Summary" }] : [] });

describe("verifyExperience", () => {
  it("reports uncovered sections and roles missing after discarded claims", () => {
    const result = verifyExperience({ content: content([unit("a", "rules", "A rule."), ...Array.from({ length: 4 }, (_, index) => unit(`ok${index}`, "rules", "A rule.")), unit("bad", "exceptions", "Not here.")]), files: [source], unread: [{ path: "extra.md", reason: "missing" }], roles: ["rules", "exceptions"] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") {
      expect(result.report.missingRoles).toEqual(["exceptions"]);
      expect(result.report.uncovered.map((section) => section.heading)).toEqual(["Next", "Uncovered"]);
      expect(result.report.unread).toEqual([{ path: "extra.md", reason: "missing" }]);
    }
  });

  it("ignores headings inside code and returns empty when every surviving unit has no block", () => {
    const codeFile = { path: "code.md", text: "```md\n# command\n```\n" };
    const result = verifyExperience({ content: { version: 1, units: [{ ...unit("h", null, "# command"), basis: "hypothetical", evidence: [] }], blocks: [] }, files: [codeFile], unread: [], roles: [] });
    expect(sourceSections([codeFile]).map((section) => section.heading)).toEqual(["(arquivo)"]);
    expect(result).toEqual({ kind: "empty" });
  });
});
