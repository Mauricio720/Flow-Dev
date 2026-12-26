import type { ComprehensionDao } from "../../database/dao/comprehensionDao";
import type { DocumentWork } from "../../database/dao/workDocumentDao";
import { WORK_DOCUMENT_SOURCE, workDocumentRef, type WorkDocumentRef } from "../../../schemas/workDocument";
import { experienceKey, textRequestOf } from "../comprehension/comprehensionContext";
import type { WorkDocumentReader } from "./workDocumentReader";

export type RequestFailureLog = (event: { event: string; kind: string; taskId: string; error: string }) => void;
export type RequesterDeps = { reader: Pick<WorkDocumentReader, "read">; dao: Pick<ComprehensionDao, "enqueueMissingText">; hostId: string; log: RequestFailureLog };

const FAILURE_EVENT = "work_document_request_failed";

export class WorkDocumentRequester {
  constructor(private readonly deps: RequesterDeps) {}

  async request(projectId: DocumentWork["projectId"], document: WorkDocumentRef) {
    try {
      await this.enqueue(projectId, document);
    } catch (error) {
      this.deps.log({ event: FAILURE_EVENT, kind: document.kind, taskId: document.taskId, error: error instanceof Error ? error.name : typeof error });
    }
  }

  private async enqueue(projectId: string, document: WorkDocumentRef) {
    const bundle = await this.deps.reader.read(document);
    const key = bundle && experienceKey(projectId, bundle);
    if (!key) return;
    const input = { projectId, sourceType: WORK_DOCUMENT_SOURCE, ref: workDocumentRef(document) };
    await this.deps.dao.enqueueMissingText(textRequestOf(this.deps, { key, bundle, input, requestedBy: null }));
  }
}
