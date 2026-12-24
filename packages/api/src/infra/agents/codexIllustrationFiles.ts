import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

export async function latestGeneratedPng(codexHome: string) {
  const root = join(codexHome, "generated_images");
  const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
  const files = await Promise.all(entries.filter((entry) => entry.isDirectory()).flatMap((entry) => [join(root, entry.name)]).map(async (folder) => (await readdir(folder).catch(() => [])).filter((name) => name.endsWith(".png")).map((name) => join(folder, name))));
  const candidates = files.flat().map(async (path) => ({ path, modifiedAt: (await stat(path)).mtimeMs })).map((promise) => promise.catch(() => null));
  const existing = (await Promise.all(candidates)).filter((file): file is { path: string; modifiedAt: number } => file !== null).sort((left, right) => right.modifiedAt - left.modifiedAt);
  return existing[0] ? new Uint8Array(await readFile(existing[0].path)) : null;
}
