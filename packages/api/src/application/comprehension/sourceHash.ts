import { createHash } from "node:crypto";
import type { SourceFile } from "./comprehensionSource";

export function sourceHash(files: SourceFile[], scope?: string) {
  const canonical = [...files].sort((left, right) => left.path.localeCompare(right.path)).map(({ path, text }) => [path, text]);
  return createHash("sha256").update(JSON.stringify(scope ? { scope, files: canonical } : canonical)).digest("hex");
}
