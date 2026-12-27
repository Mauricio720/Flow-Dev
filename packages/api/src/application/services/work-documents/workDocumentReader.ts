import { posix } from "node:path";
import type { SourceBundle } from "../../comprehension/comprehensionSource";
import { maskSecrets } from "../../comprehension/secretMask";
import type { DocumentText, WorkDocumentDao } from "../../database/dao/workDocumentDao";
import type { WorkDocumentRef } from "../../../schemas/workDocument";
import type { PlannedSetReader } from "./plannedSetReader";

const MAX_DOCUMENT_BYTES = 200 * 1024;
const SPEC_PROFILE = "spec";
const CRITERIA_PROFILE = "criteria";
const TASK_PROFILE = "task";

type FoundDocument = { title: string; profile: string; files: DocumentText[] };
type ReadableDao = Pick<WorkDocumentDao, "spec" | "criteria" | "plannedTask" | "report">;

export class WorkDocumentReader {
  constructor(private readonly documents: ReadableDao, private readonly sets: Pick<PlannedSetReader, "read">) {}

  async read(document: WorkDocumentRef): Promise<SourceBundle | null> {
    const found = await this.find(document);
    return found ? documentBundle(found, document.taskId) : null;
  }

  private async find(document: WorkDocumentRef): Promise<FoundDocument | null> {
    if (document.kind === "tasks") return plannedSetDocument(await this.sets.read(document.taskId));
    if (document.kind === "spec") return singleDocument(SPEC_PROFILE, await this.documents.spec(document));
    if (document.kind === "criteria") return singleDocument(CRITERIA_PROFILE, await this.documents.criteria(document));
    if (document.kind === "task") return singleDocument(TASK_PROFILE, await this.documents.plannedTask(document));
    const report = await this.documents.report(document);
    return report && singleDocument(report.kind, report);
  }
}

function singleDocument(profile: string, file: DocumentText | null): FoundDocument | null {
  return file ? { title: file.path, profile, files: [file] } : null;
}

function plannedSetDocument(files: DocumentText[]): FoundDocument | null {
  const [manifest] = files;
  return manifest ? { title: manifest.path, profile: TASK_PROFILE, files } : null;
}

function documentBundle({ title, profile, files }: FoundDocument, scope: string): SourceBundle {
  const sources = files.map(({ path, content }) => ({ path: posix.basename(path), text: maskSecrets(content) }));
  const blocked = blockedReason(sources.map(({ text }) => text).join(""));
  return { title, profile, files: blocked ? [] : sources, unread: [], relations: [], blocked, scope };
}

function blockedReason(text: string): SourceBundle["blocked"] {
  if (!text.trim()) return "empty";
  if (text.includes("\0")) return "not_text";
  return Buffer.byteLength(text, "utf8") > MAX_DOCUMENT_BYTES ? "too_large" : null;
}
