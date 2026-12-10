export const MANUAL_TEST_REPORT_DIR = ".flow-spec/teste-manual";

export type ManualTestReportFiles = {
  read(input: { folder: string; guideId: string }): Promise<string | null>;
  remove(input: { folder: string; guideId: string }): Promise<void>;
};
