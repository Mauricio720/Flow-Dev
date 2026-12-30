import type { BaseIntegrationRecord } from "../../database/dao/baseIntegrationDao";
import type { PublicationBaseCheckView } from "./publicationTypes";

export function shownBaseRecord(publication: BaseIntegrationRecord | null, opened: BaseIntegrationRecord | null) {
  if (!opened || (publication && publication.createdAt >= opened.createdAt)) return publication;
  return { ...opened, pullRequests: publication?.pullRequests ?? opened.pullRequests };
}

export function publicationBaseView(record: BaseIntegrationRecord | null, hasWorktree: boolean): PublicationBaseCheckView | null {
  if (!record) return null;
  const blocking = record.moment === "publication" && hasWorktree && (record.result === "conflict" || record.result === "unavailable");
  return { id: record.id, moment: record.moment as "publication" | "opened", baseBranch: record.baseBranch, baseSha: record.baseSha, result: record.result, files: record.files, extraFiles: record.extraFiles, pullRequests: record.pullRequests, failure: record.failure, at: record.createdAt.toISOString(), blocking };
}
