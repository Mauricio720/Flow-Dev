import { posix } from "node:path";
import type { SourceBundle, SourceFile, UnreadReference } from "../../comprehension/comprehensionSource";
import type { GuideEntry, GuideFolderReader } from "./guideTypes";
import { citedReferences } from "./citedReferences";
import { maskSecrets } from "../../comprehension/secretMask";
import { instructionBundle } from "./instructionBundle";

const MAX_FILE_BYTES = 200 * 1024;
const MAX_TOTAL_BYTES = 200 * 1024;
const MAX_REFERENCES = 20;

type GuideBundleInput = { reader: GuideFolderReader; folder: string; entry: GuideEntry; profile: string };
type ReferenceInput = { reader: GuideFolderReader; folder: string; entry: GuideEntry; path: string; projectPath?: string; files: SourceFile[]; unread: UnreadReference[]; seen: Set<string>; nested: UnreadReference[] };

export async function guideBundle({ reader, folder, entry, profile }: GuideBundleInput): Promise<SourceBundle> {
  if (entry.type === "instruction") return instructionBundle({ reader, folder, entry, profile });
  const primary = await reader.read(folder, entry.path);
  if (primary.kind !== "content") return blockedBundle(entry, profile, primary.kind === "failed" && primary.reason === "too_large" ? "too_large" : "empty");
  const main = maskSecrets(primary.content);
  if (!main.trim()) return blockedBundle(entry, profile, "empty");
  if (hasNullByte(main)) return blockedBundle(entry, profile, "not_text");
  if (Buffer.byteLength(main, "utf8") > MAX_FILE_BYTES) return blockedBundle(entry, profile, "too_large");
  const files: SourceFile[] = [{ path: posix.basename(entry.path), text: main }];
  const unread: UnreadReference[] = [];
  const seen = new Set([entry.path]);
  const nested: UnreadReference[] = [];
  const references = citedReferences(entry, main);
  for (const reference of references) await readReference({ reader, folder, entry, path: reference.path, projectPath: reference.projectPath, files, unread, seen, nested });
  const nestedSeen = new Set<string>();
  unread.push(...nested.filter((reference) => {
    if (seen.has(reference.path) || unread.some((item) => item.path === reference.path) || nestedSeen.has(reference.path)) return false;
    nestedSeen.add(reference.path);
    return true;
  }));
  return { title: entry.path, profile, files, unread, relations: [], blocked: null };
}

async function readReference({ reader, folder, entry, path, projectPath, files, unread, seen, nested }: ReferenceInput) {
  if (seen.has(path)) return;
  seen.add(path);
  if (files.length - 1 >= MAX_REFERENCES) { unread.push({ path, reason: "count_limit" }); return; }
  if (!isSupportedReference(entry, path)) {
    unread.push(await unsupportedReference({ reader, folder, entry, path, projectPath }));
    return;
  }
  if (!isAllowedReference(entry, path)) {
    unread.push(await outsideReference({ reader, folder, entry, path, projectPath }));
    return;
  }
  const result = await reader.read(folder, path);
  if (result.kind === "outside") { unread.push({ path, reason: "outside" }); return; }
  if (result.kind === "failed") { unread.push(await failedReference({ reader, folder, entry, path, projectPath, reason: result.reason })); return; }
  if (Buffer.byteLength(result.content, "utf8") > MAX_FILE_BYTES || totalBytes(files) + result.byteSize > MAX_TOTAL_BYTES) { unread.push({ path, reason: "size_limit" }); return; }
  const text = maskSecrets(result.content);
  if (hasNullByte(text)) { unread.push({ path, reason: "unreadable" }); return; }
  files.push({ path: posix.relative(posix.dirname(entry.path), path), text });
  citedReferences({ ...entry, path }, text).forEach((reference) => nested.push({ path: reference.path, reason: "second_level" }));
}

function blockedBundle(entry: GuideEntry, profile: string, blocked: SourceBundle["blocked"]): SourceBundle { return { title: entry.path, profile, files: [], unread: [], relations: [], blocked }; }
function isSupportedReference(entry: GuideEntry, path: string) { return entry.type === "skill" && /\.(?:md|txt)$/iu.test(path); }
function isAllowedReference(entry: GuideEntry, path: string) { return !path.startsWith("../") && (entry.type !== "skill" || path.startsWith(`${posix.dirname(entry.path)}/`)); }
type FailedReferenceInput = { reader: GuideFolderReader; folder: string; entry: GuideEntry; path: string; projectPath?: string; reason: string };
async function failedReference({ reader, folder, entry, path, projectPath, reason }: FailedReferenceInput): Promise<UnreadReference> {
  if (reason !== "not_found") return { path, reason: reason === "too_large" ? "size_limit" : "unreadable" };
  if (entry.type === "skill" && await projectGuideExists({ reader, folder, path: projectPath })) return { path: projectPath!, reason: "outside_skill" };
  return { path, reason: "missing" };
}
type ProjectGuideExistsInput = { reader: GuideFolderReader; folder: string; path?: string };
async function projectGuideExists({ reader, folder, path }: ProjectGuideExistsInput) {
  if (!path) return false;
  const result = await reader.read(folder, path);
  return result.kind === "content" || result.kind === "failed" && result.reason === "too_large";
}
async function unsupportedReference({ reader, folder, entry, path, projectPath }: Omit<FailedReferenceInput, "reason">) {
  if (entry.type === "skill" && projectPath && projectPath !== path && await referenceIsMissing(reader, folder, path) && await projectGuideExists({ reader, folder, path: projectPath })) return { path: projectPath, reason: "outside_skill" };
  return { path, reason: "unsupported" };
}
async function referenceIsMissing(reader: GuideFolderReader, folder: string, path: string) {
  const result = await reader.read(folder, path);
  return result.kind === "failed" && result.reason === "not_found";
}
async function outsideReference({ reader, folder, entry, path, projectPath }: Omit<FailedReferenceInput, "reason">) {
  if (entry.type === "skill" && await projectGuideExists({ reader, folder, path: projectPath ?? path })) return { path: projectPath ?? path, reason: "outside_skill" };
  return { path, reason: entry.type === "skill" ? "outside_skill" : "outside" };
}
function totalBytes(files: SourceFile[]) { return files.reduce((sum, file) => sum + Buffer.byteLength(file.text, "utf8"), 0); }
function hasNullByte(value: string) { return value.includes("\0"); }
