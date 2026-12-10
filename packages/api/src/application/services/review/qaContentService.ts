import type { QaContentDao, QaContentInput, QaImageSummary, QaPlanInput } from "../../database/dao/qaContentDao";
import { TaskError } from "../tasks/taskErrors";
import { citedBugIds } from "./qaBugCitations";
import { reportSummary } from "./qaReportSummary";
import { qaRoundBugs } from "./qaRoundBugs";
import { qaCycleBugs, type QaBugs } from "./qaCycleBugs";
import type { QaBugBrief } from "./qaRoundBugs";

const MAX_REPORT_BYTES = 1_048_576;

export type QaContent = {
  report: { markdown: string } | { unavailable: "too_large" | "missing"; path: string };
  images: QaImageSummary[];
  summary: { overview: string | null; operatorActions: string | null };
  bugs: QaBugBrief[];
};
export type QaPlan = { documents: { path: string; group: "journeys" | "charters" | "scenarios" | "other"; markdown: string }[] };

export class QaContentService {
  constructor(private readonly dao: QaContentDao) {}

  async content(input: QaContentInput): Promise<QaContent> {
    const round = await this.dao.roundContent(input);
    if (!round) throw new TaskError("task_unavailable");
    const path = round.reportPath ?? "";
    if (round.tooLarge) return unavailableContent({ unavailable: "too_large", path }, round.images);
    if (round.markdown === null) return unavailableContent({ unavailable: "missing", path }, round.images);
    if (Buffer.byteLength(round.markdown, "utf8") > MAX_REPORT_BYTES) return unavailableContent({ unavailable: "too_large", path }, round.images);
    const summary = reportSummary(round.markdown);
    const ids = citedBugIds(round.markdown);
    const versions = round.reviewedAt && ids.length ? await this.dao.bugVersionsAt({ taskId: input.taskId, paths: ids.map((id) => `docs/qa/bugs/${id}.md`), at: round.reviewedAt }) : [];
    return { report: { markdown: round.markdown }, images: round.images, summary, bugs: qaRoundBugs(ids, versions) };
  }

  async plan(input: QaPlanInput): Promise<QaPlan> {
    const documents = await this.dao.planDocuments(input);
    if (!documents) throw new TaskError("task_unavailable");
    const latest = new Map(documents.map((document) => [document.path, document]));
    return { documents: [...latest.values()].sort((left, right) => left.path.localeCompare(right.path)).map((document) => ({ ...document, group: planGroup(document.path) })) };
  }

  async bugs(input: QaPlanInput): Promise<QaBugs> {
    const result = await qaCycleBugs(this.dao, input);
    if (!result) throw new TaskError("task_unavailable");
    return result;
  }
}

function unavailableContent(report: { unavailable: "too_large" | "missing"; path: string }, images: QaImageSummary[]): QaContent {
  return { report, images, summary: { overview: null, operatorActions: null }, bugs: [] };
}

function planGroup(path: string): QaPlan["documents"][number]["group"] {
  if (path.includes("/journeys/")) return "journeys";
  if (path.includes("/charters/")) return "charters";
  if (path.includes("/scenarios/")) return "scenarios";
  return "other";
}
