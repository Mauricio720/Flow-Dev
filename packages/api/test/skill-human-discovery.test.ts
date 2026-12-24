import { afterEach, describe, expect, it } from "vitest";
import { mkdir, symlink, unlink, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { FsGuideFolderReader } from "../src/infra/skill-human/fsGuideFolderReader";
import { cleanGuideFolders, guideFolder } from "./skill-human-support";

afterEach(cleanGuideFolders);

describe("FsGuideFolderReader", () => {
  it("lists tracked, new, direct-root and grouped guide files with paths", async () => {
    const root = await guideFolder();
    await createFile(root, "AGENTS.md");
    await createFile(root, "apps/web/AGENTS.md");
    await createFile(root, ".claude/CLAUDE.md");
    await createFile(root, ".agents/rules/api/rest.md");
    await createFile(root, ".agents/rules/notes.txt");
    await createFile(root, ".claude/skills/alpha/SKILL.md");
    await createFile(root, ".agents/skills/beta/SKILL.md");
    const entries = await new FsGuideFolderReader().list(root);
    expect(entries).toEqual(expect.arrayContaining([
      { type: "instruction", path: "AGENTS.md" }, { type: "instruction", path: "apps/web/AGENTS.md" }, { type: "instruction", path: ".claude/CLAUDE.md" },
      { type: "rule", path: ".agents/rules/api/rest.md" }, { type: "skill", path: ".claude/skills/alpha/SKILL.md" }, { type: "skill", path: ".agents/skills/beta/SKILL.md" },
    ]));
    expect(entries.some((entry) => entry.path.endsWith("notes.txt"))).toBe(false);
  });

  it("reads ignored guide folders directly but excludes ignored files outside the groups", async () => {
    const root = await guideFolder();
    await createFile(root, ".gitignore", ".claude/\ndist/\n");
    await createFile(root, ".claude/skills/ignored/SKILL.md");
    await createFile(root, "dist/AGENTS.md");
    const paths = (await new FsGuideFolderReader().list(root)).map((entry) => entry.path);
    expect(paths).toContain(".claude/skills/ignored/SKILL.md");
    expect(paths).not.toContain("dist/AGENTS.md");
  });

  it("includes symlinked directories inside the checkout and excludes ones outside", async () => {
    const root = await guideFolder();
    const outside = await guideFolder();
    await createFile(root, "real/rules/inside.md");
    await createFile(outside, "outside.md");
    await mkdir(join(root, ".agents"), { recursive: true });
    await symlink(join(root, "real/rules"), join(root, ".agents/rules"));
    await symlink(join(outside, "outside.md"), join(root, ".agents/outside.md"));
    const paths = (await new FsGuideFolderReader().list(root)).map((entry) => entry.path);
    expect(paths).toContain(".agents/rules/inside.md");
    expect(paths).not.toContain(".agents/outside.md");
  });

  it("lists a rule linked to an in-project Markdown file and hides an outside link", async () => {
    const root = await guideFolder();
    const outside = await guideFolder();
    await createFile(root, "docs/shared.md", "Shared rule.");
    await createFile(outside, "external.md", "External.");
    await createFile(outside, "hidden-skill/SKILL.md", "External skill.");
    await mkdir(join(root, ".agents/rules"), { recursive: true });
    await mkdir(join(root, ".agents/skills"), { recursive: true });
    await symlink(join(root, "docs/shared.md"), join(root, ".agents/rules/linked.md"));
    await symlink(join(outside, "external.md"), join(root, ".agents/rules/external.md"));
    await symlink(join(outside, "hidden-skill"), join(root, ".agents/skills/hidden-skill"));
    const paths = (await new FsGuideFolderReader().list(root)).map((entry) => entry.path);
    expect(paths).toContain(".agents/rules/linked.md");
    expect(paths).not.toContain(".agents/rules/external.md");
    expect(paths).not.toContain(".agents/skills/hidden-skill/SKILL.md");
  });

  it("includes new nested instructions and excludes tracked instructions deleted from disk", async () => {
    const root = await guideFolder();
    await createFile(root, "apps/web/AGENTS.md");
    await createFile(root, "apps/web/CLAUDE.md");
    await createFile(root, "apps/web/.claude/CLAUDE.md");
    execFileSync("git", ["add", "apps/web/AGENTS.md"], { cwd: root });
    await unlink(join(root, "apps/web/AGENTS.md"));
    const paths = (await new FsGuideFolderReader().list(root)).map((entry) => entry.path);
    expect(paths).toContain("apps/web/CLAUDE.md");
    expect(paths).toContain("apps/web/.claude/CLAUDE.md");
    expect(paths).not.toContain("apps/web/AGENTS.md");
  });

  it("includes a skill directory linked to another folder inside the project", async () => {
    const root = await guideFolder();
    await createFile(root, "shared/linked/SKILL.md", "Linked skill.");
    await mkdir(join(root, ".agents/skills"), { recursive: true });
    await symlink(join(root, "shared/linked"), join(root, ".agents/skills/linked"));
    const paths = (await new FsGuideFolderReader().list(root)).map((entry) => entry.path);
    expect(paths).toContain(".agents/skills/linked/SKILL.md");
  });
});

async function createFile(root: string, path: string, content = "Guide text.") {
  const fullPath = join(root, path);
  await mkdir(join(fullPath, ".."), { recursive: true });
  await writeFile(fullPath, content);
}
