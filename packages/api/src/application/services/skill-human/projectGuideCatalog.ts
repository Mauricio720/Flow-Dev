import { Buffer } from "node:buffer";
import { sourceHash } from "../../comprehension/sourceHash";
import type { SourceBundle } from "../../comprehension/comprehensionSource";
import type { GuideEntry, GuideFolderReader, GuideType } from "./guideTypes";
import { guideBundle } from "./guideBundle";
import { guideDescription, guideName } from "./guideIdentity";
import { guideRelations } from "./guideRelations";
import { maskSecrets } from "./secretMask";

export type GuideItem = { ref: string; type: GuideType; name: string; description: string; paths: string[]; otherVersions: { ref: string; path: string }[]; bundle: SourceBundle; sourceHash: string | null };

export class ProjectGuideCatalog {
  constructor(private readonly reader: GuideFolderReader) {}

  async items(folder: string): Promise<GuideItem[]> {
    const entries = await this.reader.list(folder);
    const candidates = await Promise.all(entries.map((entry) => buildCandidate(this.reader, folder, entry)));
    return guideRelations(mergeCandidates(candidates.filter((item): item is GuideItem => item !== null)));
  }
}

async function buildCandidate(reader: GuideFolderReader, folder: string, entry: GuideEntry): Promise<GuideItem | null> {
  const read = await reader.read(folder, entry.path);
  const oversized = read.kind === "failed" && read.reason === "too_large";
  if (read.kind !== "content" && !oversized) return null;
  const text = read.kind === "content" ? maskSecrets(read.content) : "";
  const bundle = await guideBundle({ reader, folder, entry, profile: entry.type });
  bundle.title = maskSecrets(bundle.title);
  const hash = bundle.blocked ? null : sourceHash(bundle.files);
  return { ref: Buffer.from(entry.path).toString("base64url"), type: entry.type, name: guideName(entry, text), description: guideDescription(entry, text), paths: [maskSecrets(entry.path)], otherVersions: [], bundle, sourceHash: hash };
}

function mergeCandidates(items: GuideItem[]) {
  const groups = new Map<string, GuideItem[]>();
  for (const item of items) groups.set(`${item.type}:${item.name}`, [...(groups.get(`${item.type}:${item.name}`) ?? []), item]);
  return [...groups.values()].flatMap(mergeIdentity);
}

function mergeIdentity(items: GuideItem[]) {
  const sorted = [...items].sort((left, right) => left.paths[0]!.localeCompare(right.paths[0]!));
  const byHash = new Map<string, GuideItem[]>();
  for (const item of sorted) byHash.set(item.sourceHash ?? item.ref, [...(byHash.get(item.sourceHash ?? item.ref) ?? []), item]);
  if (byHash.size === 1) return [mergeEqual([...byHash.values()][0]!)];
  return sorted.map((item, index) => ({ ...item, otherVersions: sorted.filter((_other, otherIndex) => otherIndex !== index).map((other) => ({ ref: other.ref, path: other.paths[0]! })) }));
}

function mergeEqual(items: GuideItem[]) {
  const [preferred] = items;
  return { ...preferred!, paths: items.flatMap((item) => item.paths).sort(), otherVersions: [], ref: preferred!.ref };
}
