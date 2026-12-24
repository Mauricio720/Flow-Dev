import { afterEach, describe, expect, it } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { FsGuideFolderReader } from "../src/infra/skill-human/fsGuideFolderReader";
import { guideBundle } from "../src/application/services/skill-human/guideBundle";
import { cleanGuideFolders, guideFolder } from "./skill-human-support";

afterEach(cleanGuideFolders);

describe("guideBundle", () => {
  it("reads only cited first-level references and marks second-level paths", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/demo/SKILL.md", "Read [a](references/a.md).");
    await put(root, ".agents/skills/demo/references/a.md", "See [c](c.md) and password: process.env.X");
    await put(root, ".agents/skills/demo/references/b.md", "Not cited");
    await put(root, ".agents/skills/demo/references/c.md", "Second level");
    const bundle = await guideBundle({ reader: new FsGuideFolderReader(), folder: root, entry: { type: "skill", path: ".agents/skills/demo/SKILL.md" }, profile: "skill" });
    expect(bundle.files.map((file) => file.path)).toEqual(["SKILL.md", "references/a.md"]);
    expect(bundle.files[1]?.text).toContain("password: process.env.X");
    expect(bundle.unread).toEqual([{ path: ".agents/skills/demo/references/c.md", reason: "second_level" }]);
  });

  it("blocks an oversized source and caps cited files at twenty", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/large/SKILL.md", "x".repeat(200 * 1024 + 1));
    const large = await guideBundle({ reader: new FsGuideFolderReader(), folder: root, entry: { type: "skill", path: ".agents/skills/large/SKILL.md" }, profile: "skill" });
    expect(large.blocked).toBe("too_large");
    const links = Array.from({ length: 21 }, (_, index) => `[${index}](r${index}.md)`).join("\n");
    await put(root, ".agents/skills/many/SKILL.md", links);
    for (let index = 0; index < 21; index += 1) await put(root, `.agents/skills/many/r${index}.md`, "reference");
    const many = await guideBundle({ reader: new FsGuideFolderReader(), folder: root, entry: { type: "skill", path: ".agents/skills/many/SKILL.md" }, profile: "skill" });
    expect(many.files).toHaveLength(21);
    expect(many.unread).toEqual([{ path: ".agents/skills/many/r20.md", reason: "count_limit" }]);
  });

  it("accepts exactly 200 KB and applies the total 200 KB cap to references", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/exact/SKILL.md", "x".repeat(200 * 1024));
    const exact = await guideBundle({ reader: new FsGuideFolderReader(), folder: root, entry: { type: "skill", path: ".agents/skills/exact/SKILL.md" }, profile: "skill" });
    expect(exact.blocked).toBeNull();
    expect(exact.files[0]?.text).toHaveLength(200 * 1024);
    const references = "[a](a.md)\n[b](b.md)\n";
    await put(root, ".agents/skills/total/SKILL.md", references + "x".repeat(150 * 1024 - references.length));
    await put(root, ".agents/skills/total/a.md", "a".repeat(40 * 1024));
    await put(root, ".agents/skills/total/b.md", "b".repeat(30 * 1024));
    const total = await guideBundle({ reader: new FsGuideFolderReader(), folder: root, entry: { type: "skill", path: ".agents/skills/total/SKILL.md" }, profile: "skill" });
    expect(total.files.map((file) => file.path)).toEqual(["SKILL.md", "a.md"]);
    expect(total.unread).toEqual([{ path: ".agents/skills/total/b.md", reason: "size_limit" }]);
  });

  it("records missing, outside and unsupported references without reading them", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "@missing.md @../outside.md @scripts/do.py");
    const bundle = await guideBundle({ reader: new FsGuideFolderReader(), folder: root, entry: { type: "instruction", path: "AGENTS.md" }, profile: "instruction" });
    expect(bundle.unread).toEqual([{ path: "missing.md", reason: "missing" }, { path: "../outside.md", reason: "outside" }, { path: "scripts/do.py", reason: "unsupported" }]);
  });

  it("keeps a skill inside its folder and reports existing project files outside it", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/a/SKILL.md", "[other](../b/SKILL.md)\n[project](/docs/z.md)");
    await put(root, ".agents/skills/b/SKILL.md", "Other skill.");
    await put(root, "docs/z.md", "Project guide.");
    const bundle = await guideBundle({ reader: new FsGuideFolderReader(), folder: root, entry: { type: "skill", path: ".agents/skills/a/SKILL.md" }, profile: "skill" });
    expect(bundle.files.map((file) => file.path)).toEqual(["SKILL.md"]);
    expect(bundle.unread).toEqual([
      { path: ".agents/skills/b/SKILL.md", reason: "outside_skill" },
      { path: "docs/z.md", reason: "outside_skill" },
    ]);
  });

  it("deduplicates second-level references, omits files read directly, and reports unsupported paths", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/demo/SKILL.md", "[a](a.md)\n[b](b.md)\n[s](scripts/x.py)\n[missing](missing.md)");
    await put(root, ".agents/skills/demo/a.md", "[b](b.md) [s](scripts/x.py) [c](c.md) [c again](c.md)");
    await put(root, ".agents/skills/demo/b.md", "done");
    await put(root, ".agents/skills/demo/c.md", "second level");
    await put(root, ".agents/skills/demo/scripts/x.py", "print('not read')");
    const bundle = await guideBundle({ reader: new FsGuideFolderReader(), folder: root, entry: { type: "skill", path: ".agents/skills/demo/SKILL.md" }, profile: "skill" });
    expect(bundle.files.map((file) => file.path)).toEqual(["SKILL.md", "a.md", "b.md"]);
    expect(bundle.unread).toEqual([
      { path: ".agents/skills/demo/scripts/x.py", reason: "unsupported" },
      { path: ".agents/skills/demo/missing.md", reason: "missing" },
      { path: ".agents/skills/demo/c.md", reason: "second_level" },
    ]);
  });

  it("does not treat at signs in prose or code as instruction imports", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "shadcn@latest `@theme` `@custom-variant` `@/lib/utils`\n```ts\n@inside-code.md\n```\n@missing.md");
    const bundle = await guideBundle({ reader: new FsGuideFolderReader(), folder: root, entry: { type: "instruction", path: "AGENTS.md" }, profile: "instruction" });
    expect(bundle.unread).toEqual([{ path: "missing.md", reason: "missing" }]);
  });
});

async function put(root: string, path: string, text: string) {
  const fullPath = join(root, path);
  await mkdir(join(fullPath, ".."), { recursive: true });
  await writeFile(fullPath, text);
}
