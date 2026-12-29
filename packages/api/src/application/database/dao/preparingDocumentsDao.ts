export type PreparationProgress = "moving" | "stalled";

export interface PreparingDocumentsDao {
  progress(input: { taskId: string; hostId: string; now: Date }): Promise<PreparationProgress | null>;
}
