import { IssueImagePublisher } from "../application/services/tasks/issueImagePublisher";
import { TaskImageController } from "../controllers/taskImageController";
import { requireDatabase } from "./database/client";
import { DrizzleTaskDao } from "./database/dao/tasks/drizzleTaskDao";
import { DrizzleTaskImageDao } from "./database/dao/tasks/drizzleTaskImageDao";
import { PopplerPdfInspector } from "./documents/popplerPdfInspector";
import { GitHubHttpIssueImageStore } from "./github/githubIssueImageStore";
import { createRepositoryAccessService } from "./repositoryAccessFactory";

export function createProductionTaskImageController() {
  const database = requireDatabase();
  return new TaskImageController({ tasks: new DrizzleTaskDao(database), images: new DrizzleTaskImageDao(database), repositories: createRepositoryAccessService(database), pdfs: new PopplerPdfInspector() });
}

export function createIssueImagePublisher(database: ReturnType<typeof requireDatabase>) {
  return new IssueImagePublisher(new DrizzleTaskImageDao(database), new GitHubHttpIssueImageStore());
}
