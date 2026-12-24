import { afterEach, describe, expect, it } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { FsGuideFolderReader } from "../src/infra/skill-human/fsGuideFolderReader";
import { guideBundle } from "../src/application/services/skill-human/guideBundle";
import { cleanGuideFolders, guideFolder } from "./skill-human-support";

afterEach(cleanGuideFolders);

describe("guide bundle citations", () => {
  it("counts file-shaped code and reports project guides outside a skill", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/demo/SKILL.md", "`--no-verify` `main` `task_<id>.md` `pnpm --dir packages/api exec vitest run src/x.test.ts` `scripts/x.py` `AGENTS.md` [external](https://example.com/a.md) [anchor](#details) [local](references/guide.md)");
    await put(root, "AGENTS.md", "Project instructions.");
    await put(root, ".agents/skills/demo/references/guide.md", "`--no-verify` `main` `task_<id>.md`");
    const result = await createBundle(root, ".agents/skills/demo/SKILL.md");
    expect(result.files.map((file) => file.path)).toEqual(["SKILL.md", "references/guide.md"]);
    expect(result.unread).toEqual([{ path: ".agents/skills/demo/scripts/x.py", reason: "unsupported" }, { path: "AGENTS.md", reason: "outside_skill" }]);
  });

  it("reports any existing project file as outside_skill and preserves local unsupported and missing reasons", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/demo/SKILL.md", "[guide](docs/guia.md) [source](apps/web/x.ts) `scripts/x.py` [missing](nada.md)");
    await put(root, "docs/guia.md", "Guide.");
    await put(root, "apps/web/x.ts", "export const x = 1;");
    await put(root, ".agents/skills/demo/scripts/x.py", "print('local')");
    const result = await createBundle(root, ".agents/skills/demo/SKILL.md");
    expect(result.unread.toSorted((left, right) => left.path.localeCompare(right.path))).toEqual([
      { path: ".agents/skills/demo/nada.md", reason: "missing" },
      { path: ".agents/skills/demo/scripts/x.py", reason: "unsupported" },
      { path: "apps/web/x.ts", reason: "outside_skill" },
      { path: "docs/guia.md", reason: "outside_skill" },
    ]);
  });

  it("reports an oversized project reference as outside_skill", async () => {
    const root = await guideFolder();
    await put(root, ".agents/skills/demo/SKILL.md", "[large guide](docs/grande.md)");
    await put(root, "docs/grande.md", "x".repeat(1024 * 1024 + 1));
    const result = await createBundle(root, ".agents/skills/demo/SKILL.md");
    expect(result.unread).toEqual([{ path: "docs/grande.md", reason: "outside_skill" }]);
  });
});

async function createBundle(folder: string, path: string) {
  return guideBundle({ reader: new FsGuideFolderReader(), folder, entry: { type: "skill", path }, profile: "skill" });
}

async function put(root: string, path: string, text: string) {
  const fullPath = join(root, path);
  await mkdir(join(fullPath, ".."), { recursive: true });
  await writeFile(fullPath, text);
}
