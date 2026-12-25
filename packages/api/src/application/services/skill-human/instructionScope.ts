import { posix } from "node:path";
import type { GuideEntry } from "./guideTypes";

function scopePath(path: string) {
  const directory = posix.dirname(path);
  if (posix.basename(path) === "CLAUDE.md" && posix.basename(directory) === ".claude") return posix.dirname(directory) === "." ? "" : posix.dirname(directory);
  return directory === "." ? "" : directory;
}

function isParent(parent: string, child: string) {
  return parent === "" || child === parent || child.startsWith(`${parent}/`);
}

function distance(path: string) {
  return scopePath(path).split("/").filter(Boolean).length;
}

export function instructionScope(entries: GuideEntry[], opened: GuideEntry): GuideEntry[] {
  const candidates = entries.filter((entry) => entry.type === "instruction" && posix.basename(entry.path) === posix.basename(opened.path));
  const targetScope = scopePath(opened.path);
  const related = candidates.filter((entry) => {
    const candidateScope = scopePath(entry.path);
    return isParent(candidateScope, targetScope) || isParent(targetScope, candidateScope);
  });
  const above = related.filter((entry) => entry.path !== opened.path && isParent(scopePath(entry.path), targetScope)).sort((left, right) => distance(right.path) - distance(left.path) || left.path.localeCompare(right.path));
  const below = related.filter((entry) => entry.path !== opened.path && !above.includes(entry)).sort((left, right) => left.path.localeCompare(right.path));
  return [opened, ...above, ...below];
}
