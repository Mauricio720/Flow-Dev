import type { RegressionContentDao, RegressionContentInput } from "../../database/dao/regressionContentDao";
import { TaskError } from "../tasks/taskErrors";
import { readRegressionReport, type RegressionCounts } from "./regressionReport";

export type RegressionContent = { report: string | null; counts: RegressionCounts | null };

export class RegressionContentService {
  constructor(private readonly dao: RegressionContentDao) {}

  async content(input: RegressionContentInput): Promise<RegressionContent> {
    const round = await this.dao.roundReport(input);
    if (!round) throw new TaskError("task_unavailable");
    if (round.markdown === null) return { report: null, counts: null };
    const reading = readRegressionReport(round.markdown);
    return { report: round.markdown, counts: reading.ok ? reading.counts : null };
  }
}
