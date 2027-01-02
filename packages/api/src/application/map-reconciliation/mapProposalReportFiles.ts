export const MAP_PROPOSAL_REPORT_DIR = ".flow-spec/mapa";

export type MapProposalReportFiles = {
  read(input: { folder: string; runId: string }): Promise<string | null>;
  remove(input: { folder: string; runId: string }): Promise<void>;
};
