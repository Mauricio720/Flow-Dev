import { posix } from "node:path";

export type QaImageFailure = "outside" | "not_found" | "not_image" | "too_large" | "limit";
export type QaImageRef = { sourcePath: string; alt: string; failure: QaImageFailure | null };

const MAX_IMAGES_PER_ROUND = 40;
const IMAGE_LINK = /!\[([^\]]*)\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
const REMOTE_IMAGE = /^https?:\/\//i;

function referenceOf(reportPath: string, alt: string, destination: string): QaImageRef | null {
  if (REMOTE_IMAGE.test(destination)) return null;
  const absolute = posix.isAbsolute(destination);
  const sourcePath = absolute ? destination : posix.normalize(posix.join(posix.dirname(reportPath), destination));
  const outside = absolute || sourcePath === ".." || sourcePath.startsWith("../");
  return { sourcePath, alt, failure: outside ? "outside" : null };
}

export function qaImageRefs(input: { reportPath: string; markdown: string }): QaImageRef[] {
  const refs: QaImageRef[] = [];
  const seen = new Set<string>();
  for (const match of input.markdown.matchAll(IMAGE_LINK)) {
    const ref = referenceOf(input.reportPath, match[1] ?? "", match[2] ?? match[3] ?? "");
    if (!ref || seen.has(ref.sourcePath)) continue;
    seen.add(ref.sourcePath);
    refs.push({ ...ref, failure: ref.failure ?? (refs.length >= MAX_IMAGES_PER_ROUND ? "limit" : null) });
  }
  return refs;
}
