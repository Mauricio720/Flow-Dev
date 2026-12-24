import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const folders: string[] = [];

export async function guideFolder() {
  const folder = await mkdtemp(join(tmpdir(), "guide-folder-"));
  folders.push(folder);
  execFileSync("git", ["init", "-q"], { cwd: folder });
  return folder;
}

export async function cleanGuideFolders() {
  await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })));
}
