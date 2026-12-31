import type { LocalAgentRunner } from "../application/agents/localAgentRunner";
import { MapChatWorker } from "../controllers/mapChatWorker";
import { createAgentSettingsService } from "./agentComposition";
import { createMapChangeService } from "./applicationMapComposition";
import { LocalMapAgentGateway } from "./application-map/localMapAgentGateway";
import type { requireDatabase } from "./database/client";
import { DrizzleMapChatWorkerDao } from "./database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapPromptDao } from "./database/dao/application-map/drizzleMapPromptDao";
import { machineIdentity } from "./terminal/machineIdentity";

export function createMapChatWorker(input: { database: ReturnType<typeof requireDatabase>; runner: LocalAgentRunner; hostId?: string; pollMs?: number }) {
  const { database } = input;
  const hostId = input.hostId ?? machineIdentity();
  return new MapChatWorker({ claims: new DrizzleMapChatWorkerDao(database), gateway: new LocalMapAgentGateway(new DrizzleMapPromptDao(database), input.runner), changes: createMapChangeService(database), agents: createAgentSettingsService(database), hostId, pollMs: input.pollMs });
}
