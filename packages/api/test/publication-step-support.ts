import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { DrizzleSessionControlDao } from "../src/infra/database/dao/terminal/drizzleSessionControlDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { taskTerminalEvents, taskTerminalSessions } from "../src/infra/database/schema";
import { PublicationFinisher } from "../src/application/services/publication/publicationFinisher";
import { PublicationStep } from "../src/application/services/publication/publicationStep";
import { FsPublicationReportFiles } from "../src/infra/publication/fsPublicationReportFiles";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { realPublicationFixture } from "./publication-support";

export const PUBLICATION_NOW = new Date("2026-11-28T12:00:00Z");

export async function publicationStepWorld() {
  const base = await realPublicationFixture();
  const input = { taskId: base.work.setup.taskId, projectId: base.work.setup.project.id, actorId: base.work.setup.ownerId, requestKey: crypto.randomUUID(), baseBranch: "main", choice: { agent: "claude" as const, model: "opus", effort: "max" } };
  const view = await base.service.start(input);
  const folder = (await new DrizzleTerminalSessionDao(base.work.setup.database).findById(view.sessionId!))!.checkoutPath;
  const publication = await new DrizzlePublicationDao(base.work.setup.database).findByRequestKey({ startedBy: input.actorId, requestKey: input.requestKey });
  const publications = new DrizzlePublicationDao(base.work.setup.database);
  const files = new FsPublicationReportFiles();
  const logs: { event: string; fields?: Record<string, string | number | boolean | null> }[] = [];
  const finisher = new PublicationFinisher({ publications, controls: new DrizzleSessionControlDao(base.work.setup.database), files, log: { finished: (fields) => logs.push({ event: "publication_finished", fields }) } });
  const createStep = () => new PublicationStep({ publications, sessions: new DrizzleReviewCycleWorkerDao(base.work.setup.database), files, loader: { taskContext: async () => ({ issueNumber: 41, issue: null, repository: { owner: "acme", name: "app" }, checkoutRoot: folder, checkoutPath: folder, mode: "worktree" }) }, finisher, hostId: machineIdentity(), now: () => PUBLICATION_NOW });
  return { ...base, input, view, publication: publication!, folder, files, logs, step: createStep(), createStep, async setStatus(status: "waiting" | "ended" | "interrupted" | "launch_failed" | "asking", launchError: string | null = null) { await base.work.setup.database.update(taskTerminalSessions).set({ status, launchError }).where(eq(taskTerminalSessions.id, view.sessionId!)); }, async completeTurn(sessionId = view.sessionId!) { await base.work.setup.database.update(taskTerminalSessions).set({ status: "waiting" }).where(eq(taskTerminalSessions.id, sessionId)); await base.work.setup.database.insert(taskTerminalEvents).values({ sessionId, kind: "waiting", summary: "Turn ended", occurredAt: PUBLICATION_NOW }); }, async writeReport(id: string, content: string) { const path = join(folder, ".flow-spec", "publicacao"); await mkdir(path, { recursive: true }); await writeFile(join(path, `${id}.md`), content); } };
}
