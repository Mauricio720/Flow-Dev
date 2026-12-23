export type PdfInspection = { status: "readable"; pages: number } | { status: "unreadable" } | { status: "unavailable" };

export interface PdfInspector {
  inspect(content: Uint8Array): Promise<PdfInspection>;
}
