import type { LocalAgentRunner } from "../application/agents/localAgentRunner";
import type { ComprehensionRegistry } from "../application/comprehension/comprehensionRegistry";
import { ComprehensionIllustrationWorker } from "../controllers/comprehensionIllustrationWorker";
import { ComprehensionTextWorker } from "../controllers/comprehensionTextWorker";
import { ComprehensionWorkerPool } from "../controllers/comprehensionWorkerPool";
import { createAgentSettingsService } from "./agentComposition";
import type { CodexIllustrationRunner } from "./agents/codexIllustrationRunner";
import { CodexComprehensionImageGateway } from "./comprehension/codexComprehensionImageGateway";
import { LocalComprehensionTextGateway } from "./comprehension/localComprehensionTextGateway";
import { createComprehensionRegistry } from "./comprehensionComposition";
import type { requireDatabase } from "./database/client";
import { DrizzleComprehensionDao } from "./database/dao/comprehension/drizzleComprehensionDao";
import { DrizzleComprehensionWorkerDao } from "./database/dao/comprehension/drizzleComprehensionWorkerDao";
import { machineIdentity } from "./terminal/machineIdentity";

export type ComprehensionWorkerInput = {
  database: ReturnType<typeof requireDatabase>;
  runner: LocalAgentRunner;
  illustrations: CodexIllustrationRunner;
  hostId?: string;
  registry?: ComprehensionRegistry;
  pollMs?: number;
};

export function createComprehensionWorkerPool(input: ComprehensionWorkerInput) {
  const { database } = input;
  const hostId = input.hostId ?? machineIdentity();
  const claims = new DrizzleComprehensionWorkerDao(database);
  const registry = input.registry ?? createComprehensionRegistry(database, hostId);
  const text = new ComprehensionTextWorker({ claims, registry, agents: createAgentSettingsService(database), gateway: new LocalComprehensionTextGateway(input.runner), hostId });
  const illustrations = new ComprehensionIllustrationWorker({ claims, experiences: new DrizzleComprehensionDao(database), gateway: new CodexComprehensionImageGateway(input.illustrations), hostId });
  return new ComprehensionWorkerPool(text, illustrations, { pollMs: input.pollMs });
}
