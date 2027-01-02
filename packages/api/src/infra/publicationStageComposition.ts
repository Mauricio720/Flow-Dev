import { PublicationStageLoader, type StageTask } from "../application/services/publication/publicationStageLoader";
import { WorktreeRemovalService } from "../application/services/worktrees/worktreeRemovalService";
import type { Database } from "./database/client";
import { DrizzlePublicationDao } from "./database/dao/publication/drizzlePublicationDao";
import { DrizzleExecutionReviewDao } from "./database/dao/execution-review/drizzleExecutionReviewDao";
import { DrizzleReviewCycleDao } from "./database/dao/review/drizzleReviewCycleDao";
import { DrizzleTerminalExecutionDao } from "./database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleWorktreeChoiceDao } from "./database/dao/worktrees/drizzleWorktreeChoiceDao";
import { DrizzleTaskPlanningDao } from "./database/dao/tasks/drizzleTaskPlanningDao";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { DrizzleLocalCheckoutDao } from "./database/dao/projects/drizzleLocalCheckoutDao";
import { ExecGitCheckoutInspector } from "./terminal/execGitCheckoutInspector";
import { GitBranchOrigin } from "./worktrees/gitBranchOrigin";
import { GitCheckoutBranchPreparer } from "./worktrees/gitCheckoutBranchPreparer";
import { GitWorktreeManager } from "./worktrees/gitWorktreeManager";
import { effectiveChoice } from "../application/services/worktrees/worktreeRules";
import { createWorkCodeService } from "./workCodeComposition";
import { createMapSituation } from "./mapSituationComposition";
import { machineIdentity } from "./terminal/machineIdentity";
import { DrizzleBaseIntegrationDao } from "./database/dao/worktrees/drizzleBaseIntegrationDao";
import { BaseBackupCleanup } from "../application/services/worktrees/baseBackupCleanup";
import { GitBaseIntegrator } from "./worktrees/gitBaseIntegrator";
import { GitBaseBranchSource } from "./worktrees/gitBaseBranchSource";

type TaskScope = { taskId: string; projectId: string };

export function stageTaskReader(database: Database, hostId = machineIdentity()) {
  const planning = new DrizzleTaskPlanningDao(database);
  const projects = new DrizzleProjectDao(database);
  const checkouts = new DrizzleLocalCheckoutDao(database, hostId);
  const choices = new DrizzleWorktreeChoiceDao(database);
  return async ({ taskId, projectId, operatorId }: TaskScope & { operatorId?: string }): Promise<StageTask | null> => {
    const [projection, project, worktree] = await Promise.all([planning.projection(taskId), projects.findById(projectId), choices.state(taskId)]);
    if (!projection.source || !project) return null;
    const folderOwnerId = operatorId ?? projection.source.claim?.operatorUserId;
    const checkout = folderOwnerId ? await checkouts.find(folderOwnerId, projectId) : null;
    return { issueNumber: projection.source.issueNumber, issue: { title: projection.source.title, body: projection.source.bodyMarkdown }, repository: { owner: project.repository?.owner ?? "", name: project.repository?.name ?? "" }, checkoutRoot: checkout?.path ?? null, checkoutPath: checkout?.path ?? null, mode: effectiveChoice(worktree).mode };
  };
}

export function createBaseBackupCleanup(database: Database, hostId?: string) {
  return new BaseBackupCleanup({ tasks: stageTaskReader(database, hostId), integrations: new DrizzleBaseIntegrationDao(database), integrator: new GitBaseIntegrator(new GitBaseBranchSource()), report: (error) => console.error("base_backup_cleanup_failed", error) });
}

export function createWorktreeRemovalService(database: Database) {
  return new WorktreeRemovalService({ choices: new DrizzleWorktreeChoiceDao(database), publications: new DrizzlePublicationDao(database), reviews: new DrizzleReviewCycleDao(database), sessions: new DrizzleTerminalExecutionDao(database), worktrees: new GitWorktreeManager(new ExecGitCheckoutInspector()), backups: createBaseBackupCleanup(database) });
}

export function createPublicationStageLoader(database: Database, hostId = machineIdentity()) {
  return new PublicationStageLoader({ task: stageTaskReader(database, hostId), publications: new DrizzlePublicationDao(database), reviews: new DrizzleReviewCycleDao(database), code: createWorkCodeService(database, hostId), executionReviews: new DrizzleExecutionReviewDao(database), sessions: new DrizzleTerminalExecutionDao(database), choices: new DrizzleWorktreeChoiceDao(database), origins: new GitBranchOrigin(), branches: new GitCheckoutBranchPreparer(), removal: createWorktreeRemovalService(database), integrations: new DrizzleBaseIntegrationDao(database), maps: createMapSituation(database, hostId) });
}
