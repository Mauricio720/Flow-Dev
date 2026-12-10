export type QaContentInput = { projectId: string; taskId: string; cycleId: string; round: number };
export type QaImageSummary = { sourcePath: string; imageId: string; failure: "outside" | "not_found" | "not_image" | "too_large" | "limit" | null };
export type QaRoundContent = { reportPath: string | null; markdown: string | null; reviewedAt: Date | null; tooLarge?: boolean; images: QaImageSummary[] };
export type QaPlanInput = Omit<QaContentInput, "round">;
export type QaPlanDocument = { path: string; markdown: string };
export type QaBugVersionInput = { taskId: string; paths: string[]; at: Date; atByPath?: Record<string, Date> };
export type QaCycleRound = { number: number; reviewedAt: Date | null; markdown: string | null; images: QaImageSummary[] };

export interface QaContentDao {
  roundContent(input: QaContentInput): Promise<QaRoundContent | null>;
  planDocuments(input: QaPlanInput): Promise<QaPlanDocument[] | null>;
  bugVersionsAt(input: QaBugVersionInput): Promise<QaPlanDocument[]>;
  verdictRoundsOfCycle(input: { projectId: string; taskId: string; cycleId: string }): Promise<QaCycleRound[] | null>;
}
