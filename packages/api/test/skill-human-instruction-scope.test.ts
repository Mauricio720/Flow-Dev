import { afterEach, describe, expect, it } from "vitest";
import { mkdir, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { FsGuideFolderReader } from "../src/infra/skill-human/fsGuideFolderReader";
import { guideBundle } from "../src/application/services/skill-human/guideBundle";
import { ProjectGuideCatalog } from "../src/application/services/skill-human/projectGuideCatalog";
import { cleanGuideFolders, guideFolder } from "./skill-human-support";

afterEach(cleanGuideFolders);

describe("instruction scope bundle", () => {
  it("MC V-01a opens root and web AGENTS together, with the opened file first", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "Raiz");
    await put(root, "apps/web/AGENTS.md", "Web");
    const rootBundle = await read(root, "AGENTS.md");
    const webBundle = await read(root, "apps/web/AGENTS.md");
    expect(rootBundle.files.map((file) => file.path)).toEqual(["AGENTS.md", "apps/web/AGENTS.md"]);
    expect(webBundle.files.map((file) => file.path)).toEqual(["apps/web/AGENTS.md", "AGENTS.md"]);
  });

  it("MC V-01c excludes sibling instruction names and resolves imports from each source folder", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "Root");
    await put(root, "apps/web/AGENTS.md", "@guide.md");
    await put(root, "apps/web/guide.md", "Local guide");
    await put(root, "packages/api/AGENTS.md", "Sibling");
    await put(root, "CLAUDE.md", "Other name");
    const bundle = await read(root, "apps/web/AGENTS.md");
    expect(bundle.files.map((file) => file.path)).toEqual(["apps/web/AGENTS.md", "apps/web/guide.md", "AGENTS.md"]);
    expect(bundle.files.some((file) => file.path === "packages/api/AGENTS.md" || file.path === "CLAUDE.md")).toBe(false);
  });

  it("MC V-01e includes Claude instructions and their imports in scope order", async () => {
    const root = await guideFolder();
    await put(root, "CLAUDE.md", "@AGENTS.md");
    await put(root, ".claude/CLAUDE.md", "@AGENTS.md");
    await put(root, "AGENTS.md", "Agents root");
    await put(root, "apps/web/CLAUDE.md", "Web Claude");
    await put(root, "apps/web/AGENTS.md", "Web agents");
    const rootBundle = await read(root, "CLAUDE.md");
    const claudeFolderBundle = await read(root, ".claude/CLAUDE.md");
    expect(rootBundle.files.map((file) => file.path)).toContain("apps/web/CLAUDE.md");
    expect(claudeFolderBundle.files.map((file) => file.path)).toContain("apps/web/CLAUDE.md");
    expect(claudeFolderBundle.files.map((file) => file.path)).toEqual([".claude/CLAUDE.md", "AGENTS.md", "CLAUDE.md", "apps/web/CLAUDE.md"]);
  });

  it("MC V-01f keeps the opened instructions and imports before later files when limits cut the bundle", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "@base.md\n" + "a".repeat(199 * 1024));
    await put(root, "base.md", "b".repeat(80 * 1024));
    await put(root, "apps/web/AGENTS.md", "w".repeat(8 * 1024));
    const bundle = await read(root, "AGENTS.md");
    expect(bundle.files.map((file) => file.path)).toEqual(["AGENTS.md"]);
    expect(bundle.unread).toEqual([{ path: "base.md", reason: "size_limit" }, { path: "apps/web/AGENTS.md", reason: "size_limit" }]);
  });

  it("MC V-01b opens the nested instruction with both imports and both scoped instructions", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "@root.md");
    await put(root, "root.md", "Root import");
    await put(root, "apps/web/AGENTS.md", "@web.md");
    await put(root, "apps/web/web.md", "Web import");
    const bundle = await read(root, "apps/web/AGENTS.md");
    expect(bundle.files.map(({ path }) => path)).toEqual(["apps/web/AGENTS.md", "apps/web/web.md", "AGENTS.md", "root.md"]);
  });

  it("MC V-01f keeps no more than twenty total files and lists the rest as unread", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", Array.from({ length: 21 }, (_, index) => `@part-${index}.md`).join("\n"));
    for (let index = 0; index < 21; index += 1) await put(root, `part-${index}.md`, `Parte ${index}`);
    const bundle = await read(root, "AGENTS.md");
    expect(bundle.files).toHaveLength(20);
    expect(bundle.unread).toContainEqual({ path: "part-19.md", reason: "count_limit" });
    expect(bundle.unread).toContainEqual({ path: "part-20.md", reason: "count_limit" });
  });

  it("MC V-01g masks secrets and rejects imports that resolve outside the project", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "token: ghp_12345678901234567890 @../outside.md");
    await put(root, "apps/web/AGENTS.md", "Web");
    const outside = join(root, "..", "outside.md");
    await writeFile(outside, "outside");
    const bundle = await read(root, "AGENTS.md");
    expect(bundle.files[0]?.text).not.toContain("ghp_12345678901234567890");
    expect(bundle.unread).toContainEqual({ path: "../outside.md", reason: "outside" });
  });

  it("MC V-01g does not include an external symbolic link", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "@outside.md");
    const outside = join(root, "..", "outside-instruction.md");
    await writeFile(outside, "outside");
    await symlink(outside, join(root, "outside.md"));
    const bundle = await read(root, "AGENTS.md");
    expect(bundle.files.map((file) => file.path)).toEqual(["AGENTS.md"]);
    expect(bundle.unread).toContainEqual({ path: "outside.md", reason: "outside" });
  });

  it("MC V-01g blocks empty, binary and oversized opened instructions even when another instruction exists", async () => {
    const root = await guideFolder();
    await put(root, "apps/web/AGENTS.md", "Web");
    await put(root, "AGENTS.md", "   ");
    expect((await read(root, "AGENTS.md")).blocked).toBe("empty");
    await put(root, "AGENTS.md", "binary\0content");
    expect((await read(root, "AGENTS.md")).blocked).toBe("not_text");
    await put(root, "AGENTS.md", "x".repeat(200 * 1024 + 1));
    expect((await read(root, "AGENTS.md")).blocked).toBe("too_large");
  });

  it("MC V-01g marks a binary import unreadable", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "@binary.md");
    await put(root, "binary.md", "binary\0content");
    expect((await read(root, "AGENTS.md")).unread).toContainEqual({ path: "binary.md", reason: "unreadable" });
  });

  it("MC V-01g reads ignored root instruction files once while excluding ignored nested files", async () => {
    const root = await guideFolder();
    await put(root, ".gitignore", "CLAUDE.md\n.claude/\ndist/\n");
    await put(root, "AGENTS.md", "Root agents");
    await put(root, "CLAUDE.md", "Root Claude");
    await put(root, ".claude/CLAUDE.md", "Hidden Claude");
    await put(root, "dist/AGENTS.md", "Ignored build output");
    const entries = await new FsGuideFolderReader().list(root);
    expect(entries.map(({ path }) => path).filter((path) => path === "CLAUDE.md" || path === ".claude/CLAUDE.md")).toEqual([".claude/CLAUDE.md", "CLAUDE.md"]);
    expect(entries.some(({ path }) => path === "dist/AGENTS.md")).toBe(false);
  });

  it("MC V-01b orders three ancestor instructions from nearest to root", async () => {
    const root = await guideFolder();
    for (const path of ["a/b/c/AGENTS.md", "a/b/AGENTS.md", "a/AGENTS.md", "AGENTS.md"]) await put(root, path, path);
    const bundle = await read(root, "a/b/c/AGENTS.md");
    expect(bundle.files.map((file) => file.path)).toEqual(["a/b/c/AGENTS.md", "a/b/AGENTS.md", "a/AGENTS.md", "AGENTS.md"]);
  });

  it("MC V-01e applies nested claude instructions to the containing folder and resolves imports there", async () => {
    const root = await guideFolder();
    await put(root, "apps/web/.claude/CLAUDE.md", "@guide.md\nNested rules");
    await put(root, "apps/web/guide.md", "Web guide");
    await put(root, "apps/web/.claude/guide.md", "Wrong nested guide");
    await put(root, "apps/web/src/CLAUDE.md", "Target");
    const bundle = await read(root, "apps/web/src/CLAUDE.md");
    expect(bundle.files.map((file) => file.path)).toContain("apps/web/.claude/CLAUDE.md");
    expect(bundle.files.map((file) => file.path)).toContain("apps/web/guide.md");
    expect(bundle.files.map((file) => file.path)).not.toContain("apps/web/.claude/guide.md");
  });

  it("MC V-01d resolves root and web Claude imports from their own folders", async () => {
    const root = await guideFolder();
    await put(root, "CLAUDE.md", "@AGENTS.md");
    await put(root, "AGENTS.md", "Root agents");
    await put(root, "apps/web/CLAUDE.md", "@AGENTS.md");
    await put(root, "apps/web/AGENTS.md", "Web agents");
    const bundle = await read(root, "apps/web/CLAUDE.md");
    expect(bundle.files.map(({ path }) => path)).toEqual([
      "apps/web/CLAUDE.md",
      "apps/web/AGENTS.md",
      "CLAUDE.md",
      "AGENTS.md",
    ]);
  });

  it("MC V-01c includes only instruction files with the opened basename", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "Opened instructions");
    await put(root, "CLAUDE.md", "Different instruction name");
    await put(root, ".claude/CLAUDE.md", "Claude agent instructions");
    const bundle = await read(root, "AGENTS.md");
    expect(bundle.files.map(({ path }) => path)).toEqual(["AGENTS.md"]);
  });

  it("MC V-01h keeps an instruction citation on the citing folder only", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "Root policy");
    await put(root, "apps/web/AGENTS.md", "See `demo`.\n");
    await put(root, ".agents/skills/demo/SKILL.md", "---\nname: demo\ndescription: Demo skill\n---\nSkill text.");
    const items = await new ProjectGuideCatalog(new FsGuideFolderReader()).items(root);
    const rootAgents = items.find((item) => item.paths.includes("AGENTS.md"));
    const webAgents = items.find((item) => item.paths.includes("apps/web/AGENTS.md"));
    expect(rootAgents?.bundle.relations).toEqual([]);
    expect(webAgents?.bundle.relations).toMatchObject([{ direction: "cites", path: "apps/web/AGENTS.md", line: 1 }]);
  });

  it("MC V-01i changes both instruction hashes when root instructions change, not the skill hash", async () => {
    const root = await guideFolder();
    await put(root, "AGENTS.md", "Root policy");
    await put(root, "apps/web/AGENTS.md", "Web policy");
    await put(root, ".agents/skills/demo/SKILL.md", "---\nname: demo\ndescription: Demo skill\n---\nSkill text.");
    const catalog = new ProjectGuideCatalog(new FsGuideFolderReader());
    const before = await catalog.items(root);
    await put(root, "AGENTS.md", "Root policy changed");
    const after = await catalog.items(root);
    const hash = (items: typeof before, path: string) => items.find((item) => item.paths.includes(path))?.sourceHash;
    expect(hash(after, "AGENTS.md")).not.toBe(hash(before, "AGENTS.md"));
    expect(hash(after, "apps/web/AGENTS.md")).not.toBe(hash(before, "apps/web/AGENTS.md"));
    expect(hash(after, ".agents/skills/demo/SKILL.md")).toBe(hash(before, ".agents/skills/demo/SKILL.md"));
  });
});

async function read(folder: string, path: string) {
  return guideBundle({ reader: new FsGuideFolderReader(), folder, entry: { type: "instruction", path }, profile: "instruction" });
}

async function put(root: string, path: string, text: string) {
  const fullPath = join(root, path);
  await mkdir(dirname(fullPath), { recursive: true });
  await writeFile(fullPath, text);
}
