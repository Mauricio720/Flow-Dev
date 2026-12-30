import { WorkBaseService } from "../application/services/worktrees/workBaseService";
import type { Database } from "./database/client";
import { DrizzleBaseIntegrationDao } from "./database/dao/worktrees/drizzleBaseIntegrationDao";
import { stageTaskReader } from "./publicationStageComposition";
import { createWorkCodeService } from "./workCodeComposition";
import { GitBaseBranchSource } from "./worktrees/gitBaseBranchSource";
import { GitBaseIntegrator } from "./worktrees/gitBaseIntegrator";
import { GitBranchOrigin } from "./worktrees/gitBranchOrigin";
import { StructuredBaseIntegrationLog } from "../application/services/worktrees/baseIntegrationLog";
import { ConsoleSessionLog } from "../application/services/terminal/sessionLog";
import { WorkBaseResolution } from "../application/services/worktrees/workBaseResolution";
import { PullRequestConflicts } from "../application/services/worktrees/pullRequestConflicts";
import { RepositoryAuthorizationService } from "../application/github/repositoryAuthorizationService";
import { DrizzleRepositoryAuthorizationStore } from "./database/dao/drizzleRepositoryAuthorizationStore";
import { oauthClient, tokenCipher } from "./composition";
import { GitHubPullRequestGateway } from "./github/githubPullRequestGateway";
import { GitPullRequestMerge } from "./worktrees/gitPullRequestMerge";

function pullRequestConflicts(database: Database) {
  const cipher = tokenCipher();
  const authorization = new RepositoryAuthorizationService(new DrizzleRepositoryAuthorizationStore(database, cipher), oauthClient(), cipher);
  return new PullRequestConflicts({ auth: authorization, gateway: new GitHubPullRequestGateway(), merge: new GitPullRequestMerge((deadlineMs) => new GitBaseBranchSource(deadlineMs)) });
}

export function createWorkBaseResolution(database: Database, hostId?: string) {
  const integrator = new GitBaseIntegrator(new GitBaseBranchSource());
  return new WorkBaseResolution({ work: createWorkBaseService(database, hostId), tasks: stageTaskReader(database, hostId), integrator, integrations: new DrizzleBaseIntegrationDao(database), code: createWorkCodeService(database, hostId), log: baseIntegrationLog() });
}

function baseIntegrationLog() {
  const sessionLog = new ConsoleSessionLog();
  return new StructuredBaseIntegrationLog((entry) => sessionLog.info(entry.event, { ...entry }));
}

export function createWorkBaseService(database: Database, hostId?: string) {
  return new WorkBaseService({ tasks: stageTaskReader(database, hostId), origins: new GitBranchOrigin(), integrator: new GitBaseIntegrator(new GitBaseBranchSource()), integrations: new DrizzleBaseIntegrationDao(database), code: createWorkCodeService(database, hostId), log: baseIntegrationLog(), pullRequests: pullRequestConflicts(database) });
}
