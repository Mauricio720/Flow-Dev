import { MAX_DOCUMENT_PAGES, PDF_CONTENT_TYPE } from "../../agents/agentDocuments";
import type { PdfInspection } from "../../documents/pdfInspector";
import { TaskError } from "./taskErrors";
import { imageContentType } from "./taskImageRules";

export const MAX_PDF_BYTES = 10 * 1024 * 1024;
const PDF_SIGNATURE = "%PDF-";

export function attachmentContentType(content: Uint8Array) {
  const start = Buffer.from(content.subarray(0, PDF_SIGNATURE.length)).toString("latin1");
  if (start !== PDF_SIGNATURE) return imageContentType(content);
  if (content.byteLength > MAX_PDF_BYTES) throw new TaskError("pdf_too_large");
  return PDF_CONTENT_TYPE;
}

export function assertReadablePdf(inspection: PdfInspection) {
  if (inspection.status === "unavailable") throw new TaskError("pdf_reader_unavailable");
  if (inspection.status === "unreadable") throw new TaskError("pdf_unreadable");
  if (inspection.pages > MAX_DOCUMENT_PAGES) throw new TaskError("pdf_too_long");
}
