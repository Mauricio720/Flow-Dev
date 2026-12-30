import { PublicationFinisher } from "../application/services/publication/publicationFinisher";
import { PublicationStep } from "../application/services/publication/publicationStep";
import { DrizzlePublicationDao } from "./database/dao/publication/drizzlePublicationDao";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { FsPublicationReportFiles } from "./publication/fsPublicationReportFiles";
import { ConsolePublicationLog } from "../application/services/publication/publicationLog";
import type { WorkerParts } from "./sessionWorkerParts";
import { createPublicationWorktreeCleanup } from "./worktreeComposition";
import { PublicationOpenedCheck } from "../application/services/publication/publicationOpenedCheck";
import { createWorkBaseService } from "./workBaseComposition";
import { createBaseBackupCleanup } from "./publicationStageComposition";

export function buildPublicationStep(parts: WorkerParts) {
  const publications = new DrizzlePublicationDao(parts.database);
  const files = new FsPublicationReportFiles();
  const finisher = new PublicationFinisher({ publications, controls: parts.control, files, log: new ConsolePublicationLog(), notifications: parts.notifications, worktreeCleanup: createPublicationWorktreeCleanup(parts.database), backups: createBaseBackupCleanup(parts.database, parts.identity.hostId), openedCheck: new PublicationOpenedCheck(createWorkBaseService(parts.database, parts.identity.hostId), (error) => console.error("publication_opened_base_check_failed", error)) });
  const projects = new DrizzleProjectDao(parts.database);
  const loader = { taskContext: async ({ projectId }: { taskId: string; projectId: string }) => {
    const repository = (await projects.findById(projectId))?.repository;
    return repository ? { issueNumber: null, issue: null, repository: { owner: repository.owner, name: repository.name }, checkoutRoot: null, checkoutPath: null, mode: null } : null;
  } };
  return new PublicationStep({ publications, sessions: parts.reviewCycles, files, loader, finisher, hostId: parts.identity.hostId, now: parts.now });
}
