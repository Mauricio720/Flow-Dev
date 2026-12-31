import type { LocalAgentRunner } from "../application/agents/localAgentRunner";
import { MapChatWorker } from "../controllers/mapChatWorker";
import { createAgentSettingsService } from "./agentComposition";
import { createMapChangeService } from "./applicationMapComposition";
import { maskProjectText } from "../application/application-map/projectTextMask";
import { LocalMapAgentGateway } from "./application-map/localMapAgentGateway";
import type { requireDatabase } from "./database/client";
import { DrizzleMapChatWorkerDao } from "./database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapPromptDao } from "./database/dao/application-map/drizzleMapPromptDao";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import { ProjectReadingGateway } from "./application-map/projectReadingGateway";
import { GitHubProjectTreeReader } from "./github/projectTreeReader";
import { GitHubScopedContextGateway } from "./github/scopedContextGateway";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { machineIdentity } from "./terminal/machineIdentity";

type Database = ReturnType<typeof requireDatabase>;
type WorkerInput = { database: Database; runner: LocalAgentRunner; hostId?: string; pollMs?: number; repositories?: Pick<RepositoryAccessService, "contextCredentials" | "requireWrite">; fetcher?: typeof fetch };

function createProjectReadingGateway({ database, runner, repositories, fetcher }: WorkerInput) {
  return new ProjectReadingGateway({ runner, repositories: repositories ?? createRepositoryAccessService(database), tree: new GitHubProjectTreeReader(fetcher), files: new GitHubScopedContextGateway(fetcher, maskProjectText) });
}

export function createMapChatWorker(input: WorkerInput) {
  const { database, repositories } = input;
  const hostId = input.hostId ?? machineIdentity();
  return new MapChatWorker({ claims: new DrizzleMapChatWorkerDao(database), gateway: new LocalMapAgentGateway(new DrizzleMapPromptDao(database), input.runner, createProjectReadingGateway(input)), changes: createMapChangeService(database, repositories ? { repositories } : undefined), agents: createAgentSettingsService(database), hostId, pollMs: input.pollMs });
}
