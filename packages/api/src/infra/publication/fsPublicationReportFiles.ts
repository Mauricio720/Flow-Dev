import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import type { PublicationReportFiles } from "../../application/publication/publicationReportFiles";

const PUBLICATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REPORT_DIRECTORY = ".flow-spec/publicacao";

function reportPath(folder: string, publicationId: string) {
  if (!PUBLICATION_ID.test(publicationId)) throw new Error("Identificador de publicação inválido");
  return join(folder, REPORT_DIRECTORY, `${publicationId}.md`);
}

export class FsPublicationReportFiles implements PublicationReportFiles {
  async read(input: { folder: string; publicationId: string }) {
    try {
      return await readFile(reportPath(input.folder, input.publicationId), "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async remove(input: { folder: string; publicationId: string }) {
    await rm(reportPath(input.folder, input.publicationId), { force: true });
  }
}
