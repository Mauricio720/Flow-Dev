import { normalize, posix } from "node:path";
import type { GuideEntry } from "./guideTypes";

export type CitedReference = { path: string; projectPath?: string; line: number };
export function citedReferences(entry: GuideEntry, text: string): CitedReference[] {
  const references: CitedReference[] = [];
  const lines = text.split("\n");
  const instructionLines = entry.type === "instruction" ? withoutCode(text).split("\n") : lines;
  lines.forEach((line, index) => {
    const values = entry.type === "instruction" ? atReferences(instructionLines[index] ?? "").map((value) => ({ value })) : skillReferences(line, entry.type);
    for (const reference of values) references.push({ path: resolveReference(instructionRoot(entry), reference.value), projectPath: entry.type === "skill" ? projectPath(reference.value) : undefined, line: index + 1 });
  });
  return references;
}

function atReferences(line: string) { return [...line.matchAll(/(?:^|\s)@([^\s`"'<>]+)/gu)].map((match) => match[1] ?? ""); }
function skillReferences(line: string, type: GuideEntry["type"]) {
  if (type !== "skill") return [];
  const markdown = [...line.matchAll(/\]\(([^)\s]+)(?:\s+[^)]*)?\)/gu)].map((match) => match[1] ?? "").filter(isLocalLink);
  const code = [...line.matchAll(/`([^`]+)`/gu)].map((match) => match[1] ?? "").filter(isFilePath);
  return [...markdown, ...code].map((value) => ({ value: value.split("#")[0] ?? "" }));
}
function isLocalLink(value: string) { return Boolean(value) && !value.startsWith("#") && !/^[a-z][a-z\d+.-]*:/iu.test(value); }
function isFilePath(value: string) {
  if (!value || value.startsWith("--") || /\s/u.test(value) || /[<>*(:]/u.test(value)) return false;
  const path = value.split("#")[0] ?? "";
  const extension = path.match(/\.([\w-]+)$/u)?.[1]?.toLowerCase();
  return Boolean(extension) && (["md", "txt"].includes(extension!) || path.includes("/"));
}
function withoutCode(text: string) {
  let fence: string | null = null;
  return text.split("\n").map((line) => {
    const marker = line.match(/^\s*(`{3,}|~{3,})/u)?.[1];
    if (marker) { fence = fence === null ? marker[0]! : fence === marker[0] ? null : fence; return ""; }
    return fence ? "" : line.replace(/`[^`]*`/gu, "");
  }).join("\n");
}
function resolveReference(sourcePath: string, reference: string) {
  const relativePath = reference.startsWith("/") ? reference.slice(1) : posix.join(posix.dirname(sourcePath), reference);
  return normalize(relativePath).split("\\").join("/");
}
function instructionRoot(entry: GuideEntry) {
  const directory = posix.dirname(entry.path);
  if (posix.basename(entry.path) !== "CLAUDE.md" || posix.basename(directory) !== ".claude") return entry.path;
  return posix.join(posix.dirname(directory), "CLAUDE.md");
}
function projectPath(reference: string) { return posix.normalize(reference.replace(/^\//u, "").split("#")[0] ?? ""); }
