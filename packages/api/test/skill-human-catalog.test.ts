import { afterEach, describe, expect, it } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ProjectGuideCatalog } from "../src/application/services/skill-human/projectGuideCatalog";
import type { GuideFolderReader } from "../src/application/services/skill-human/guideTypes";
import { FsGuideFolderReader } from "../src/infra/skill-human/fsGuideFolderReader";
import { cleanGuideFolders, guideFolder } from "./skill-human-support";

afterEach(cleanGuideFolders);

describe("ProjectGuideCatalog", () => {
  it("merges identical copies and retains both paths", async () => {
    const root = await guideFolder();
    const skill = "---\nname: trpc-nextjs\ndescription: tRPC guidance\n---\nUse typed procedures.\n";
    await put(root, ".agents/skills/trpc-nextjs/SKILL.md", skill);
    await put(root, ".claude/skills/trpc-nextjs/SKILL.md", skill);
    const [item] = await new ProjectGuideCatalog(new FsGuideFolderReader()).items(root);
    expect(item).toMatchObject({ name: "trpc-nextjs", description: "tRPC guidance", paths: [".agents/skills/trpc-nextjs/SKILL.md", ".claude/skills/trpc-nextjs/SKILL.md"], otherVersions: [] });
  });

  it("keeps divergent versions linked to each other and uses fallbacks for invalid headers", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/demo/SKILL.md", "---\nname: demo\ndescription: First\n---\nA first paragraph.\n");
    await put(root, ".claude/skills/demo/SKILL.md", "---\nname: demo\ndescription: Second\n---\nA second paragraph.\n");
    await put(root, ".agents/skills/no-header/SKILL.md", "# Human name\n\nThe first paragraph explains it.");
    await put(root, ".agents/skills/bad-header/SKILL.md", "---\nname: [bad\n---\nFirst paragraph after invalid YAML.");
    const items = await new ProjectGuideCatalog(new FsGuideFolderReader()).items(root);
    const demo = items.filter((item) => item.name === "demo");
    expect(demo).toHaveLength(2);
    expect(demo[0]?.otherVersions).toEqual([{ ref: demo[1]?.ref, path: ".claude/skills/demo/SKILL.md" }]);
    expect(demo[1]?.otherVersions).toEqual([{ ref: demo[0]?.ref, path: ".agents/skills/demo/SKILL.md" }]);
    expect(items.find((item) => item.name === "no-header")?.description).toBe("The first paragraph explains it.");
    expect(items.find((item) => item.name === "bad-header")?.description).toBe("First paragraph after invalid YAML.");
  });

  it("lists empty and non-text files with blocked states and without a source hash", async () => {
    const root = await guideFolder();
    await put(root, ".agents/rules/empty.md", "");
    await put(root, ".agents/rules/binary.md", "\0data");
    await put(root, ".agents/rules/a/api/rest.md", "A.");
    await put(root, ".agents/rules/b/api/rest.md", "B.");
    const items = await new ProjectGuideCatalog(new FsGuideFolderReader()).items(root);
    expect(items.map((item) => [item.name, item.bundle.blocked, item.sourceHash])).toEqual([["a/api/rest", null, expect.any(String)], ["b/api/rest", null, expect.any(String)], ["binary", "not_text", null], ["empty", "empty", null]]);
    expect(items.filter((item) => item.name.endsWith("api/rest")).every((item) => item.otherVersions.length === 0)).toBe(true);
  });

  it("keeps root and nested instruction files as independent items", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "Root guidance.");
    await put(root, "apps/web/AGENTS.md", "Web guidance.");
    const items = await new ProjectGuideCatalog(new FsGuideFolderReader()).items(root);
    expect(items.filter((item) => item.type === "instruction").map((item) => item.name)).toEqual(["AGENTS.md", "apps/web/AGENTS.md"]);
  });

  it("lists once while checking missing references from several skills", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/a/SKILL.md", "[one](one.md) [two](two.md)");
    await put(root, ".agents/skills/b/SKILL.md", "[three](three.md)");
    const fileReader = new FsGuideFolderReader();
    let listCalls = 0;
    const reader: GuideFolderReader = {
      list: async (folder) => { listCalls += 1; return fileReader.list(folder); },
      read: (folder, path) => fileReader.read(folder, path),
    };
    const items = await new ProjectGuideCatalog(reader).items(root);
    expect(items.flatMap((item) => item.bundle.unread).map((reference) => reference.reason)).toEqual(["missing", "missing", "missing"]);
    expect(listCalls).toBe(1);
  });

  it("does not expose secrets from a skill name, description, or first paragraph", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/password=abc123/SKILL.md", "---\nname: password=abc123\ndescription: password = \"header-secret\"\n---\npassword = \"paragraph-secret\"\n");
    const items = await new ProjectGuideCatalog(new FsGuideFolderReader()).items(root);
    const serialized = JSON.stringify(items);
    expect(serialized).not.toContain("abc123");
    expect(serialized).not.toContain("header-secret");
    expect(serialized).not.toContain("paragraph-secret");
  });
});

async function put(root: string, path: string, text: string) {
  const fullPath = join(root, path);
  await mkdir(join(fullPath, ".."), { recursive: true });
  await writeFile(fullPath, text);
}
