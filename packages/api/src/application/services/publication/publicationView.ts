import type { PublicationRecord } from "../../database/dao/publicationDao";
import { parsePublicationReport } from "./publicationReport";
import type { PublicationView } from "./publicationTypes";

export function publicationView(record: PublicationRecord | null, repository: { owner: string; name: string }): PublicationView | null {
  if (!record) return null;
  const outcome = parsePublicationReport({ text: record.report, repository });
  return { id: record.id, state: record.state, branch: record.branch, baseBranch: record.baseBranch, reference: record.issueReference, choice: { agent: record.agent, model: record.model, effort: record.effort }, sessionId: record.sessionId, prUrl: record.prUrl, reason: record.reason, commits: outcome.commits, leftOut: outcome.leftOut, startedAt: record.startedAt.toISOString(), finishedAt: record.finishedAt?.toISOString() ?? null };
}
