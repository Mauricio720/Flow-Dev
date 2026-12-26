import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { WorkDocumentRequester } from "./workDocumentRequester";

export type RecordedReport = { cycle: Pick<ReviewCycleRecord, "taskId" | "projectId">; reportVersionId: string | null };

export class WorkDocumentRounds {
  constructor(private readonly requester: Pick<WorkDocumentRequester, "request">) {}

  async reportRecorded({ cycle, reportVersionId }: RecordedReport) {
    if (!reportVersionId) return;
    await this.requester.request(cycle.projectId, { kind: "report", taskId: cycle.taskId, id: reportVersionId });
  }
}
