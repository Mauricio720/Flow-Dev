import { lstat } from "node:fs/promises";
import { join } from "node:path";
import { runGitListing } from "../terminal/gitCommands";

const IGNORED_LISTING = ["ls-files", "--others", "--ignored", "--exclude-standard", "--directory", "-z"];

type IgnoredPaths = { files: Set<string>; directories: Set<string>; parents: Set<string> };

export async function ignoredCollision(path: string, tree: string): Promise<{ ok: true; file: string | null } | { ok: false }> {
  const ignored = await runGitListing(path, IGNORED_LISTING);
  const incoming = await runGitListing(path, ["ls-tree", "-r", "--name-only", "-z", tree]);
  if (!ignored.ok || !incoming.ok) return { ok: false };
  const paths = indexIgnored(ignored.stdout.split("\0").filter(Boolean));
  for (const candidate of incoming.stdout.split("\0").filter(Boolean)) {
    const file = await collisionOf(path, candidate, paths);
    if (file) return { ok: true, file };
  }
  return { ok: true, file: null };
}

export function ancestorsOf(file: string) {
  const parts = file.split("/");
  return parts.slice(0, -1).map((_, position) => parts.slice(0, position + 1).join("/"));
}

function indexIgnored(entries: string[]): IgnoredPaths {
  const files = new Set(entries.filter((entry) => !entry.endsWith("/")));
  const directories = new Set(entries.filter((entry) => entry.endsWith("/")).map((entry) => entry.slice(0, -1)));
  const parents = new Set([...files, ...directories].flatMap(ancestorsOf));
  return { files, directories, parents };
}

async function collisionOf(root: string, candidate: string, ignored: IgnoredPaths) {
  if (ignored.files.has(candidate) || ignored.directories.has(candidate) || ignored.parents.has(candidate)) return candidate;
  const ancestors = ancestorsOf(candidate);
  const blocking = ancestors.find((ancestor) => ignored.files.has(ancestor));
  if (blocking) return blocking;
  if (!ancestors.some((ancestor) => ignored.directories.has(ancestor))) return null;
  return lstat(join(root, candidate)).then(() => candidate, () => null);
}
