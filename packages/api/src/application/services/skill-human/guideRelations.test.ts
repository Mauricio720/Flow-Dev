import { describe, expect, it } from "vitest";
import type { GuideItem } from "./projectGuideCatalog";
import { guideRelations } from "./guideRelations";

type ItemInput = { ref: string; type: GuideItem["type"]; name: string; path: string; text: string };
function item({ ref, type, name, path, text }: ItemInput): GuideItem {
  const filePath = type === "instruction" ? path : path.split("/").at(-1)!;
  const file = { path: filePath, text };
  return { ref, type, name, description: "Description", paths: [path], ownFiles: [file], otherVersions: [], sourceHash: "hash", bundle: { title: path, profile: type, files: [file], unread: [], relations: [], blocked: null } };
}

describe("guideRelations", () => {
  it("adds cited and cited_by directions with exact line numbers", () => {
    const sourceText = `${"\n".repeat(41)}Read \`trpc-nextjs\`.`;
    const [source, skill] = guideRelations([item({ ref: "a", type: "instruction", name: "AGENTS.md", path: "AGENTS.md", text: sourceText }), item({ ref: "b", type: "skill", name: "trpc-nextjs", path: ".agents/skills/trpc-nextjs/SKILL.md", text: "Typed API." })]);
    expect(source?.bundle.relations).toEqual([{ direction: "cites", ref: "b", type: "skill", title: "trpc-nextjs", path: "AGENTS.md", line: 42 }]);
    expect(skill?.bundle.relations).toEqual([{ direction: "cited_by", ref: "a", type: "instruction", title: "AGENTS.md", path: "AGENTS.md", line: 42 }]);
  });

  it("finds Markdown, import, and code citations but ignores ordinary text and self references", () => {
    const source = item({ ref: "a", type: "rule", name: "review", path: "rules/review.md", text: "See [the flow](../skills/review-cycle/SKILL.md), @review-cycle, and `review-cycle`. The review-cycle is clear. Own `review`." });
    const target = item({ ref: "b", type: "skill", name: "review-cycle", path: "skills/review-cycle/SKILL.md", text: "Skill." });
    const [result] = guideRelations([source, target]);
    expect(result?.bundle.relations.map((relation) => relation.ref)).toEqual(["b"]);
  });

  it("shows the repository path of the citing file, not its name inside the folder", () => {
    const source = item({ ref: "a", type: "skill", name: "flow", path: ".agents/skills/flow/SKILL.md", text: "Use `trpc-nextjs`." });
    source.ownFiles = [{ path: "SKILL.md", text: "Use `trpc-nextjs`." }];
    source.bundle.files = source.ownFiles;
    const [result] = guideRelations([source, item({ ref: "b", type: "skill", name: "trpc-nextjs", path: ".agents/skills/trpc-nextjs/SKILL.md", text: "Typed API." })]);
    expect(result?.bundle.relations.map((relation) => relation.path)).toEqual([".agents/skills/flow/SKILL.md"]);
  });

  it("resolves nested instruction paths exactly from their source and the project root", () => {
    const source = item({ ref: "source", type: "instruction", name: "apps/web/CLAUDE.md", path: "apps/web/CLAUDE.md", text: "@AGENTS.md and `AGENTS.md`." });
    source.bundle.files = [{ path: "apps/web/CLAUDE.md", text: "@AGENTS.md and `AGENTS.md`." }];
    source.ownFiles = source.bundle.files;
    const root = item({ ref: "root", type: "instruction", name: "AGENTS.md", path: "AGENTS.md", text: "Root." });
    const nested = item({ ref: "nested", type: "instruction", name: "apps/web/AGENTS.md", path: "apps/web/AGENTS.md", text: "Web." });
    const [result] = guideRelations([source, root, nested]);
    expect(result?.bundle.relations).toEqual([{ direction: "cites", ref: "nested", type: "instruction", title: "apps/web/AGENTS.md", path: "apps/web/CLAUDE.md", line: 1 }]);
  });

  it("uses the root instruction when nested guide text cites its own basename", () => {
    const source = item({ ref: "source", type: "instruction", name: "apps/web/CLAUDE.md", path: "apps/web/CLAUDE.md", text: "@AGENTS.md" });
    source.bundle.files = [{ path: "apps/web/CLAUDE.md", text: "@AGENTS.md" }, { path: "apps/web/AGENTS.md", text: "See `AGENTS.md`." }];
    source.ownFiles = source.bundle.files;
    const root = item({ ref: "root", type: "instruction", name: "AGENTS.md", path: "AGENTS.md", text: "Root." });
    const nested = item({ ref: "nested", type: "instruction", name: "apps/web/AGENTS.md", path: "apps/web/AGENTS.md", text: "See `AGENTS.md`." });
    nested.bundle.files = [{ path: "apps/web/AGENTS.md", text: "See `AGENTS.md`." }];
    nested.ownFiles = nested.bundle.files;
    const [result, rootResult, nestedResult] = guideRelations([source, root, nested]);
    expect(result?.bundle.relations).toEqual([
      { direction: "cites", ref: "nested", type: "instruction", title: "apps/web/AGENTS.md", path: "apps/web/CLAUDE.md", line: 1 },
      { direction: "cites", ref: "root", type: "instruction", title: "AGENTS.md", path: "apps/web/AGENTS.md", line: 1 },
    ]);
    expect(rootResult?.bundle.relations).toEqual([
      { direction: "cited_by", ref: "source", type: "instruction", title: "apps/web/CLAUDE.md", path: "apps/web/AGENTS.md", line: 1 },
      { direction: "cited_by", ref: "nested", type: "instruction", title: "apps/web/AGENTS.md", path: "apps/web/AGENTS.md", line: 1 },
    ]);
    expect(nestedResult?.bundle.relations).toEqual([
      { direction: "cited_by", ref: "source", type: "instruction", title: "apps/web/CLAUDE.md", path: "apps/web/CLAUDE.md", line: 1 },
      { direction: "cites", ref: "root", type: "instruction", title: "AGENTS.md", path: "apps/web/AGENTS.md", line: 1 },
    ]);
  });

  it("resolves imports only beside their source and names to every version", () => {
    const source = item({ ref: "source", type: "instruction", name: "apps/web/CLAUDE.md", path: "apps/web/CLAUDE.md", text: "@AGENTS.md; see `demo` and [one](../../.agents/skills/demo/SKILL.md)." });
    source.bundle.files = [{ path: "apps/web/CLAUDE.md", text: source.bundle.files[0]?.text ?? "" }];
    source.ownFiles = source.bundle.files;
    const root = item({ ref: "root", type: "instruction", name: "AGENTS.md", path: "AGENTS.md", text: "Root instructions." });
    const first = item({ ref: "first", type: "skill", name: "demo", path: ".agents/skills/demo/SKILL.md", text: "First." });
    const second = item({ ref: "second", type: "skill", name: "demo", path: ".claude/skills/demo/SKILL.md", text: "Second." });
    const [result] = guideRelations([source, root, first, second]);
    expect(result?.bundle.relations.map((relation) => relation.ref)).toEqual(["first", "second"]);
  });
});
