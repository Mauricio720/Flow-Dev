import { BoardPlacementService } from "../application/services/projects/boardPlacementService";
import { PublicationReconciler } from "../application/services/tasks/publicationReconciler";
import { ReadyAssignmentService } from "../application/services/tasks/readyAssignmentService";
import { TaskPublicationController } from "../controllers/taskPublicationController";
import { requireDatabase } from "./database/client";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { DrizzleTaskDao } from "./database/dao/tasks/drizzleTaskDao";
import { DrizzleTaskPublicationDao } from "./database/dao/tasks/drizzleTaskPublicationDao";
import { DrizzleTaskPublicationWorkerDao } from "./database/dao/tasks/drizzleTaskPublicationWorkerDao";
import { GitHubHttpIssueGateway } from "./github/githubIssueGateway";
import { GitHubHttpProjectBoardGateway } from "./github/githubProjectBoardGateway";
import { GitHubPublishedIssueFinder } from "./github/githubPublishedIssueFinder";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { createIssueImagePublisher } from "./taskImageComposition";

type Database = ReturnType<typeof requireDatabase>;

export function createProductionTaskPublicationController() {
  const database = requireDatabase();
  const tasks = new DrizzleTaskDao(database);
  const publications = new DrizzleTaskPublicationDao(database);
  const repositories = createRepositoryAccessService(database);
  const readyAssignment = createReadyAssignmentService(database);
  const reconciler = new PublicationReconciler({ tasks, publications, repositories, issues: new GitHubPublishedIssueFinder(), readyAssignment });
  return new TaskPublicationController(tasks, publications, repositories, new GitHubHttpIssueGateway(), readyAssignment, createIssueImagePublisher(database), reconciler);
}

export function createReadyAssignmentService(database: Database) {
  return new ReadyAssignmentService(createBoardPlacementService(database), new DrizzleTaskPublicationWorkerDao(database));
}

export function createBoardPlacementService(database: Database) {
  return new BoardPlacementService(new DrizzleProjectDao(database), new GitHubHttpProjectBoardGateway());
}
