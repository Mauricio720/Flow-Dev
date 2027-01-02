import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { ProjectGuideCatalog } from "../src/application/services/skill-human/projectGuideCatalog";
import { FsGuideFolderReader } from "../src/infra/skill-human/fsGuideFolderReader";
import { cleanGuideFolders, guideFolder } from "./skill-human-support";

afterEach(cleanGuideFolders);

describe("FsGuideFolderReader specs", () => {
  it("lists only Git-visible spec documents and keeps them outside the Skill Human catalog", async () => {
    const folder = await guideFolder();
    await createFile(folder, "docs/a/spec.md");
    await createFile(folder, "docs/b/criterios.md");
    await createFile(folder, "docs/a/notas.md");
    await createFile(folder, ".gitignore", "docs/ignored/\n");
    execFileSync("git", ["add", ".gitignore"], { cwd: folder });
    await createFile(folder, "docs/ignored/spec.md");
    expect(execFileSync("git", ["check-ignore", "docs/ignored/spec.md"], { cwd: folder }).toString()).toContain("docs/ignored/spec.md");
    const reader = new FsGuideFolderReader();
    expect(await reader.listSpecs(folder)).toEqual(["docs/a/spec.md", "docs/b/criterios.md"]);
    expect(await new ProjectGuideCatalog(reader).items(folder)).toEqual([]);
  });
});

async function createFile(root: string, path: string, content = "# Documento") {
  const fullPath = join(root, path);
  await mkdir(join(fullPath, ".."), { recursive: true });
  await writeFile(fullPath, content);
}
