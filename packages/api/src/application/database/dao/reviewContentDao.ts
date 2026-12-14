export type ReviewContentInput = { projectId: string; taskId: string; cycleId: string; round: number };
export type ReviewRoundContent = { reportPath: string | null; markdown: string | null; tooLarge: boolean };

export interface ReviewContentDao {
  roundContent(input: ReviewContentInput): Promise<ReviewRoundContent | null>;
}
