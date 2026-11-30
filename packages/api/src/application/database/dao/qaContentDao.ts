export type QaContentInput = { projectId: string; taskId: string; cycleId: string; round: number };
export type QaImageSummary = { sourcePath: string; imageId: string; failure: "outside" | "not_found" | "not_image" | "too_large" | "limit" | null };
export type QaRoundContent = { reportPath: string | null; markdown: string | null; tooLarge?: boolean; images: QaImageSummary[] };
export type QaPlanInput = Omit<QaContentInput, "round">;
export type QaPlanDocument = { path: string; markdown: string };

export interface QaContentDao {
  roundContent(input: QaContentInput): Promise<QaRoundContent | null>;
  planDocuments(input: QaPlanInput): Promise<QaPlanDocument[] | null>;
}
