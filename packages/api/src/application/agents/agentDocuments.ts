export const PDF_CONTENT_TYPE = "application/pdf";
export const MAX_DOCUMENT_PAGES = 30;
// Claude refuses requests above 100 PDF pages, so three documents of 30 pages always fit.
export const MAX_AGENT_DOCUMENTS = 3;

export function isDocument(attachment: { contentType: string }) {
  return attachment.contentType === PDF_CONTENT_TYPE;
}

export function splitDocuments<T extends { contentType: string }>(attachments: T[]) {
  return { images: attachments.filter((item) => !isDocument(item)), documents: attachments.filter(isDocument) };
}
