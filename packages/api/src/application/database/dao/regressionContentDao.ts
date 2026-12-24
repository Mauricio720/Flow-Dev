export type RegressionContentInput = { projectId: string; taskId: string; cycleId: string; round: number };

export interface RegressionContentDao {
  roundReport(input: RegressionContentInput): Promise<{ markdown: string | null } | null>;
}
