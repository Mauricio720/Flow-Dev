import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import type { ManualTestReportFiles } from "../../application/manual-test/manualTestReportFiles";
import { MANUAL_TEST_REPORT_DIR } from "../../application/manual-test/manualTestReportFiles";

const GUIDE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function reportPath(folder: string, guideId: string) {
  if (!GUIDE_ID_PATTERN.test(guideId)) throw new Error("Identificador de instruções inválido");
  return join(folder, MANUAL_TEST_REPORT_DIR, `${guideId}.md`);
}

export class FsManualTestReportFiles implements ManualTestReportFiles {
  async read(input: { folder: string; guideId: string }) {
    try {
      return await readFile(reportPath(input.folder, input.guideId), "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async remove(input: { folder: string; guideId: string }) {
    await rm(reportPath(input.folder, input.guideId), { force: true });
  }
}
