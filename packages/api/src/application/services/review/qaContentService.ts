import type { QaContentDao, QaContentInput, QaImageSummary, QaPlanInput } from "../../database/dao/qaContentDao";
import { TaskError } from "../tasks/taskErrors";

const MAX_REPORT_BYTES = 1_048_576;

export type QaContent = {
  report: { markdown: string } | { unavailable: "too_large" | "missing"; path: string };
  images: QaImageSummary[];
};
export type QaPlan = { documents: { path: string; group: "journeys" | "charters" | "scenarios" | "other"; markdown: string }[] };

export class QaContentService {
  constructor(private readonly dao: QaContentDao) {}

  async content(input: QaContentInput): Promise<QaContent> {
    const round = await this.dao.roundContent(input);
    if (!round) throw new TaskError("task_unavailable");
    const path = round.reportPath ?? "";
    if (round.tooLarge) return { report: { unavailable: "too_large", path }, images: round.images };
    if (round.markdown === null) return { report: { unavailable: "missing", path }, images: round.images };
    if (Buffer.byteLength(round.markdown, "utf8") > MAX_REPORT_BYTES) return { report: { unavailable: "too_large", path }, images: round.images };
    return { report: { markdown: round.markdown }, images: round.images };
  }

  async plan(input: QaPlanInput): Promise<QaPlan> {
    const documents = await this.dao.planDocuments(input);
    if (!documents) throw new TaskError("task_unavailable");
    const latest = new Map(documents.map((document) => [document.path, document]));
    return { documents: [...latest.values()].sort((left, right) => left.path.localeCompare(right.path)).map((document) => ({ ...document, group: planGroup(document.path) })) };
  }
}

function planGroup(path: string): QaPlan["documents"][number]["group"] {
  if (path.includes("/journeys/")) return "journeys";
  if (path.includes("/charters/")) return "charters";
  if (path.includes("/scenarios/")) return "scenarios";
  return "other";
}
