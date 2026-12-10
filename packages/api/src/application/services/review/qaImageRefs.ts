import { posix } from "node:path";

export type QaImageFailure = "outside" | "not_found" | "not_image" | "too_large" | "limit";
export type QaImageRef = { sourcePath: string; alt: string; failure: QaImageFailure | null };

const MAX_IMAGES_PER_ROUND = 40;
const IMAGE_LINK = /!\[([^\]]*)\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
const REMOTE_IMAGE = /^https?:\/\//i;

function referenceOf(sourcePath: string, alt: string, destination: string): QaImageRef | null {
  if (REMOTE_IMAGE.test(destination)) return null;
  const absolute = posix.isAbsolute(destination);
  const resolvedPath = absolute ? destination : posix.normalize(posix.join(posix.dirname(sourcePath), destination));
  const outside = absolute || resolvedPath === ".." || resolvedPath.startsWith("../");
  return { sourcePath: resolvedPath, alt, failure: outside ? "outside" : null };
}

export function imageRefsFromSources(sources: { path: string; markdown: string }[]): QaImageRef[] {
  const refs: QaImageRef[] = [];
  const seen = new Set<string>();
  for (const source of sources) {
    for (const match of source.markdown.matchAll(IMAGE_LINK)) {
      const ref = referenceOf(source.path, match[1] ?? "", match[2] ?? match[3] ?? "");
      if (!ref || seen.has(ref.sourcePath)) continue;
      seen.add(ref.sourcePath);
      refs.push({ ...ref, failure: ref.failure ?? (refs.length >= MAX_IMAGES_PER_ROUND ? "limit" : null) });
    }
  }
  return refs;
}

export function qaImageRefs(input: { reportPath: string; markdown: string }): QaImageRef[] {
  return imageRefsFromSources([{ path: input.reportPath, markdown: input.markdown }]);
}
