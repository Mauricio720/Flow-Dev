const SPEC_FILES = new Set(["spec.md", "criterios.md"]);

export function guideSpecPaths(paths: string[]) {
  return [...new Set(paths.filter((path) => SPEC_FILES.has(path.split("/").at(-1) ?? "")))].sort((left, right) => left.localeCompare(right));
}
