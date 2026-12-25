import { posix } from "node:path";
import type { Relation } from "../../comprehension/comprehensionSource";
import type { GuideItem } from "./projectGuideCatalog";

type Snippet = { value: string; resolveFromRoot: boolean };

export function guideRelations(items: GuideItem[]) {
  const relations = new Map(items.map((item) => [item.ref, [] as Relation[]]));
  for (const source of items) for (const relation of outgoingRelations(source, items)) {
    relations.get(source.ref)?.push(relation);
    relations.get(relation.ref)?.push({ ...relation, direction: "cited_by", ref: source.ref, type: source.type, title: source.name });
  }
  return items.map((item) => ({ ...item, bundle: { ...item.bundle, relations: relations.get(item.ref) ?? [] } }));
}

function outgoingRelations(source: GuideItem, items: GuideItem[]): Relation[] {
  return source.ownFiles.flatMap((file) => file.text.split("\n").flatMap((line, index) => {
    const sourcePath = source.type === "instruction" ? file.path : posix.join(posix.dirname(source.paths[0]!), file.path);
    const candidates = items.filter((target) => target.ref !== source.ref && !target.paths.includes(sourcePath));
    const targets = snippets(line).flatMap((snippet) => resolveTargets(snippet, sourcePath, candidates));
    return [...new Map(targets.map((target) => [target.ref, target])).values()].map((target) => ({ direction: "cites" as const, ref: target.ref, type: target.type, title: target.name, path: sourcePath, line: index + 1 }));
  }));
}

function snippets(line: string): Snippet[] {
  const markdown = [...line.matchAll(/\[[^\]]+\]\(([^)]+)\)/gu)].map((match) => ({ value: match[1] ?? "", resolveFromRoot: true }));
  const imports = [...line.matchAll(/(?:^|\s)@([^\s`"'<>]+)/gu)].map((match) => ({ value: match[1] ?? "", resolveFromRoot: false }));
  const code = [...line.matchAll(/`([^`]+)`/gu)].map((match) => ({ value: match[1] ?? "", resolveFromRoot: true }));
  return [...markdown, ...imports, ...code];
}

function resolveTargets(snippet: Snippet, sourcePath: string, items: GuideItem[]): GuideItem[] {
  const named = items.filter((target) => target.paths[0] !== sourcePath && ["skill", "rule"].includes(target.type) && snippet.value === target.name);
  if (named.length) return named;
  const value = snippet.value.split("#")[0] ?? "";
  const relative = snippet.resolveFromRoot && value.startsWith("/") ? null : posix.normalize(posix.join(posix.dirname(sourcePath), value));
  const local = targetForPath(relative, sourcePath, items);
  if (local) return [local];
  if (!snippet.resolveFromRoot) return [];
  const root = targetForPath(posix.normalize(value.replace(/^\//u, "")), sourcePath, items);
  return root ? [root] : [];
}

function targetForPath(path: string | null, sourcePath: string, items: GuideItem[]) {
  return path ? items.find((target) => !target.paths.includes(sourcePath) && target.paths.includes(path)) ?? null : null;
}
