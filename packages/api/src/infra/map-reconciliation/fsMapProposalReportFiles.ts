import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import type { MapProposalReportFiles } from "../../application/map-reconciliation/mapProposalReportFiles";
import { MAP_PROPOSAL_REPORT_DIR } from "../../application/map-reconciliation/mapProposalReportFiles";

const RUN_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class FsMapProposalReportFiles implements MapProposalReportFiles {
  async read(input: { folder: string; runId: string }) {
    try { return await readFile(path(input.folder, input.runId), "utf8"); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return null; throw error; }
  }
  async remove(input: { folder: string; runId: string }) { await rm(path(input.folder, input.runId), { force: true }); }
}

function path(folder: string, runId: string) {
  if (!RUN_ID_PATTERN.test(runId)) throw new Error("Identificador de proposta inválido");
  return join(folder, MAP_PROPOSAL_REPORT_DIR, `${runId}.json`);
}
