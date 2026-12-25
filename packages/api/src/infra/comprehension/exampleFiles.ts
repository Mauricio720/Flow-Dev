import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { SourceFile } from "../../application/comprehension/comprehensionSource";
import type { ExperienceContentV2 } from "../../application/comprehension/contract/content";
import type { ExperienceReportV2 } from "../../application/comprehension/contract/report";

export async function writeExampleFiles(input: { root: string; id: string; source: SourceFile[]; content: ExperienceContentV2; report: ExperienceReportV2; meta: Record<string, unknown>; images: Record<string, Uint8Array> }) {
  const parent = join(input.root, "packages/api/resources/comprehension-examples");
  const target = join(parent, input.id);
  const temporary = join(parent, `.${input.id}-${randomUUID()}`);
  const backup = join(parent, `.${input.id}-backup-${randomUUID()}`);
  await mkdir(temporary, { recursive: true });
  await writeJson(temporary, "source.json", { files: input.source });
  await writeJson(temporary, "content.json", input.content);
  await writeJson(temporary, "report.json", input.report);
  await writeJson(temporary, "meta.json", input.meta);
  for (const [name, png] of Object.entries(input.images)) await writeFile(join(temporary, `${safeName(name)}.png`), png);
  await replaceDirectory({ target, temporary, backup });
}

async function replaceDirectory(input: { target: string; temporary: string; backup: string }) {
  let backedUp = false;
  try {
    await rename(input.target, input.backup).then(() => { backedUp = true; }, (error: NodeJS.ErrnoException) => { if (error.code !== "ENOENT") throw error; });
    await rename(input.temporary, input.target);
    await rm(input.backup, { recursive: true, force: true });
  } catch (error) {
    if (backedUp) await rename(input.backup, input.target);
    await rm(input.temporary, { recursive: true, force: true });
    throw error;
  }
}

async function writeJson(folder: string, name: string, value: unknown) {
  await writeFile(join(folder, name), `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function safeName(value: string) { return value.replace(/[^a-z0-9_-]/giu, "-"); }
