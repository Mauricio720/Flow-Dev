import type { ComprehensionExperience, ComprehensionImage, ComprehensionRequest } from "../../schema/comprehension";
import type { StoredExperience, StoredRequest } from "../../../../application/database/dao/comprehensionDao";

export function storedExperience(row: ComprehensionExperience): StoredExperience {
  return { ...row, sourceFiles: row.sourceFiles as StoredExperience["sourceFiles"], content: row.content as StoredExperience["content"], report: row.report as StoredExperience["report"] };
}

export function toStoredRequest(row: ComprehensionRequest): StoredRequest {
  return { ...row, kind: row.kind as StoredRequest["kind"], state: row.state as StoredRequest["state"], reason: row.reason as StoredRequest["reason"], stage: row.stage as StoredRequest["stage"] };
}

export function imageBytes(row: ComprehensionImage) {
  return new Uint8Array(row.content);
}
