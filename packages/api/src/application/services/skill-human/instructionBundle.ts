import { posix } from "node:path";
import type { SourceBundle, SourceFile, UnreadReference } from "../../comprehension/comprehensionSource";
import { citedReferences } from "./citedReferences";
import { instructionScope } from "./instructionScope";
import type { GuideEntry, GuideFolderReader } from "./guideTypes";
import { maskSecrets } from "../../comprehension/secretMask";

const MAX_REFERENCES = 20;
const MAX_BYTES = 200 * 1024;
type BundleInput = { reader: GuideFolderReader; folder: string; entry: GuideEntry; profile: string };

export async function instructionBundle({ reader, folder, entry, profile }: BundleInput): Promise<SourceBundle> {
  const opened = await reader.read(folder, entry.path);
  if (opened.kind !== "content") return blockedBundle(entry, profile, opened.kind === "failed" && opened.reason === "too_large" ? "too_large" : "empty");
  if (hasNullByte(opened.content)) return blockedBundle(entry, profile, "not_text");
  if (!opened.content.trim()) return blockedBundle(entry, profile, "empty");
  if (Buffer.byteLength(opened.content, "utf8") > MAX_BYTES) return blockedBundle(entry, profile, "too_large");
  const entries = instructionScope(await reader.list(folder), entry);
  const files: SourceFile[] = [];
  const unread: UnreadReference[] = [];
  const seen = new Set<string>();
  for (const candidate of entries) {
    await readInstruction({ reader, folder, candidate, files, unread, seen });
    await readImports({ reader, folder, candidate, files, unread, seen });
  }
  return { title: entry.path, profile, files, unread, relations: [], blocked: null };
}

async function readInstruction(input: { reader: GuideFolderReader; folder: string; candidate: GuideEntry; files: SourceFile[]; unread: UnreadReference[]; seen: Set<string> }) {
  const { reader, folder, candidate, files, unread, seen } = input;
  if (seen.has(candidate.path)) return;
  seen.add(candidate.path);
  if (files.length >= MAX_REFERENCES) { unread.push({ path: candidate.path, reason: "count_limit" }); return; }
  const result = await reader.read(folder, candidate.path);
  if (result.kind !== "content") { unread.push({ path: candidate.path, reason: result.kind === "outside" ? "outside" : result.reason === "too_large" ? "size_limit" : "missing" }); return; }
  if (hasNullByte(result.content)) { unread.push({ path: candidate.path, reason: "unreadable" }); return; }
  const text = maskSecrets(result.content);
  if (Buffer.byteLength(text, "utf8") + totalBytes(files) > MAX_BYTES) { unread.push({ path: candidate.path, reason: "size_limit" }); return; }
  files.push({ path: candidate.path, text });
}

async function readImports(input: { reader: GuideFolderReader; folder: string; candidate: GuideEntry; files: SourceFile[]; unread: UnreadReference[]; seen: Set<string> }) {
  const { reader, folder, candidate, files, unread, seen } = input;
  const primary = files.find((file) => file.path === candidate.path);
  if (!primary) return;
  for (const reference of citedReferences(candidate, primary.text)) {
    if (seen.has(reference.path)) continue;
    seen.add(reference.path);
    if (!reference.path.endsWith(".md")) { unread.push({ path: reference.path, reason: "unsupported" }); continue; }
    if (reference.path.startsWith("../") || posix.isAbsolute(reference.path)) { unread.push({ path: reference.path, reason: "outside" }); continue; }
    if (files.length >= MAX_REFERENCES) { unread.push({ path: reference.path, reason: "count_limit" }); continue; }
    const result = await reader.read(folder, reference.path);
    if (result.kind !== "content") { unread.push({ path: reference.path, reason: result.kind === "outside" ? "outside" : result.reason === "too_large" ? "size_limit" : "missing" }); continue; }
    if (hasNullByte(result.content)) { unread.push({ path: reference.path, reason: "unreadable" }); continue; }
    const text = maskSecrets(result.content);
    if (Buffer.byteLength(text, "utf8") + totalBytes(files) > MAX_BYTES) { unread.push({ path: reference.path, reason: "size_limit" }); continue; }
    files.push({ path: posix.normalize(reference.path), text });
  }
}

function totalBytes(files: SourceFile[]) { return files.reduce((total, file) => total + Buffer.byteLength(file.text, "utf8"), 0); }
function hasNullByte(value: string) { return value.includes("\0"); }
function blockedBundle(entry: GuideEntry, profile: string, blocked: SourceBundle["blocked"]): SourceBundle { return { title: entry.path, profile, files: [], unread: [], relations: [], blocked }; }
