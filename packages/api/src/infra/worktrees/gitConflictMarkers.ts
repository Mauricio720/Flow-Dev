import { lstat, readFile } from "node:fs/promises";
import { join } from "node:path";

const CONFLICT_MARKER = /^(<<<<<<<|>>>>>>>) /m;
const ABSENT_FILE_CODES = new Set(["ENOENT", "ENOTDIR"]);

export async function conflictMarkerProblem(root: string, files: string[]) {
  for (const file of files) {
    const problem = await inspect(root, file);
    if (problem) return problem;
  }
  return null;
}

async function inspect(root: string, file: string) {
  try {
    const target = join(root, file);
    if (!(await lstat(target)).isFile()) return null;
    return CONFLICT_MARKER.test(await readFile(target, "utf8")) ? `O arquivo ${file} ainda contém marcas de conflito.` : null;
  } catch (error) {
    if (ABSENT_FILE_CODES.has((error as NodeJS.ErrnoException).code ?? "")) return null;
    return `Não foi possível conferir as marcas de conflito do arquivo ${file}.`;
  }
}
