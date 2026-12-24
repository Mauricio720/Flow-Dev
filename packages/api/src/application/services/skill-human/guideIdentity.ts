import { basename, dirname, extname, posix } from "node:path";
import { readFrontmatter } from "../tasks-set/frontmatter";
import type { GuideEntry } from "./guideTypes";

export function guideName(entry: GuideEntry, text: string) {
  if (entry.type === "instruction") return entry.path;
  if (entry.type === "skill") return stringField(readFrontmatter(text)?.data.name) || basename(dirname(entry.path));
  const rulesDirectory = entry.path.match(/^(.*?\/rules)\//u)?.[1];
  return rulesDirectory ? posix.relative(rulesDirectory, entry.path).slice(0, -extname(entry.path).length) : basename(entry.path, extname(entry.path));
}

export function guideDescription(entry: GuideEntry, text: string) {
  const frontmatter = readFrontmatter(text);
  const description = frontmatter?.data.description;
  if (typeof description === "string" && description.trim()) return description.trim();
  return firstParagraph(frontmatter?.body ?? text);
}

function stringField(value: unknown) { return typeof value === "string" && value.trim() ? value.trim() : ""; }
function firstParagraph(text: string) { return text.replace(/^---[\s\S]*?---\s*/u, "").split(/\n\s*\n/u).map((part) => part.split("\n").filter((line) => !/^\s*#+\s/u.test(line)).join(" ").trim()).find(Boolean)?.slice(0, 400) ?? "Sem descrição."; }
