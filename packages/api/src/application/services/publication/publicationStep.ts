import type { PublicationDao } from "../../database/dao/publicationDao";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { TickStep } from "../terminal/sessionTickStep";
import type { PublicationReportFiles } from "../../publication/publicationReportFiles";
import type { PublicationFinisher } from "./publicationFinisher";
import type { PublicationStageLoader } from "./publicationStageLoader";
import { publicationSessionOutcome } from "./publicationSessionOutcome";

export type PublicationStepDeps = { publications: Pick<PublicationDao, "listPublishingForHost">; sessions: Pick<ReviewCycleWorkerDao, "sessionTurn">; files: PublicationReportFiles; loader: Pick<PublicationStageLoader, "taskContext">; finisher: Pick<PublicationFinisher, "finish">; hostId: string; now: () => Date };

export class PublicationStep implements TickStep {
  readonly name = "publication";

  constructor(private readonly deps: PublicationStepDeps) {}

  async run() {
    for (const publication of await this.deps.publications.listPublishingForHost(this.deps.hostId)) await this.process(publication);
  }

  private async process(publication: Awaited<ReturnType<PublicationDao["listPublishingForHost"]>>[number]) {
    if (!publication.sessionId) return;
    const turn = await this.deps.sessions.sessionTurn(publication.sessionId);
    if (!turn) return;
    if (turn.status === "asking" || turn.pending) return;
    const completedTurn = turn.lastTurnEndedAt !== null;
    if (turn.status !== "waiting" && turn.status !== "ended" && turn.status !== "interrupted" && turn.status !== "launch_failed") return;
    if (turn.status === "waiting" && (!completedTurn || turn.pending)) return;
    const task = await this.deps.loader.taskContext({ taskId: publication.taskId, projectId: publication.projectId });
    if (!task) return;
    const text = turn.status === "launch_failed" ? null : await this.deps.files.read({ folder: turn.checkoutPath, publicationId: publication.id });
    const outcome = publicationSessionOutcome({ status: turn.status, pending: turn.pending, completedTurn, launchError: turn.launchError, text, repository: task.repository });
    if (!outcome) return;
    await this.deps.finisher.finish(publication, turn.checkoutPath, outcome, this.deps.now());
  }
}
