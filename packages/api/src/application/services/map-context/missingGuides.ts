import type { MapContextInput } from "./mapContextTypes";
import type { CheckoutFileReader } from "../../terminal/checkoutFileReader";

export async function missingMapGuides(input: { checkoutPath: string; context: MapContextInput; files: Pick<CheckoutFileReader, "read"> }): Promise<string[]> {
  const unique = new Map<string, string[]>();
  for (const target of input.context.targets) {
    for (const guide of target.guides) {
      if (!unique.has(guide.path)) unique.set(guide.path, [guide.path, ...guide.otherPaths]);
    }
  }
  const missing: string[] = [];
  for (const [primary, paths] of unique) {
    const candidates = await Promise.all(paths.map((path) => input.files.read({ checkoutPath: input.checkoutPath, path })));
    if (!candidates.some((candidate) => candidate.kind === "content")) missing.push(primary);
  }
  return missing;
}
