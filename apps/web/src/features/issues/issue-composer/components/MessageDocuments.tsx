import { DocumentIcon } from "@/components/icons";
import { ATTACHMENT_COPY } from "../imageCopy";
import { imageRoute } from "../issueImageModel";

export function MessageDocuments({ documentIds }: { documentIds: string[] }) {
  if (!documentIds.length) return null;
  return (
    <ul aria-label="PDFs anexados" className="mt-2 flex flex-wrap gap-2">
      {documentIds.map((documentId, index) => (
        <li key={documentId}>
          <a href={imageRoute(documentId)} download className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-project">
            <DocumentIcon size={16} />{`${ATTACHMENT_COPY.sentPdf} ${index + 1}`}
          </a>
        </li>
      ))}
    </ul>
  );
}
