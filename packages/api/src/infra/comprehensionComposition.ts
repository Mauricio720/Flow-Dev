import { ComprehensionRegistry } from "../application/comprehension/comprehensionRegistry";
import { ComprehensionController } from "../controllers/comprehensionController";
import { ComprehensionImageController } from "../controllers/comprehensionImageController";
import { SkillHumanController } from "../controllers/skillHumanController";
import { SkillHumanCatalogService } from "../application/services/skill-human/skillHumanCatalogService";
import { ProjectAccessService } from "../application/services/access/projectAccessService";
import { ComprehensionService } from "../application/services/comprehension/comprehensionService";
import { VerifiedCheckoutReader } from "../application/services/projects/verifiedCheckoutReader";
import { ProjectGuideCatalog } from "../application/services/skill-human/projectGuideCatalog";
import { ProjectGuideSource } from "../application/services/skill-human/projectGuideSource";
import { SKILL_HUMAN_PROFILES } from "../application/services/skill-human/skillHumanProfiles";
import { DOCUMENT_PROFILES } from "../application/comprehension/profiles";
import { createAgentSettingsService } from "./agentComposition";
import { requireDatabase } from "./database/client";
import { DrizzleComprehensionDao } from "./database/dao/comprehension/drizzleComprehensionDao";
import { DrizzleComprehensionImageDao } from "./database/dao/comprehension/drizzleComprehensionImageDao";
import { DrizzleAccessDao } from "./database/dao/drizzleAccessDao";
import { DrizzleLocalCheckoutDao } from "./database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { createLocalCheckoutService } from "./localCheckoutComposition";
import { FsGuideFolderReader } from "./skill-human/fsGuideFolderReader";
import { machineIdentity } from "./terminal/machineIdentity";
import { createWorkDocumentSource } from "./workDocumentComposition";

type Database = ReturnType<typeof requireDatabase>;

export type ComprehensionOptions = { hostId?: string; now?: () => Date; registry?: ComprehensionRegistry };

export function createProjectAccess(database: Database) {
  return new ProjectAccessService(new DrizzleProjectDao(database), new DrizzleAccessDao(database));
}

export function createProjectGuideSource(database: Database, hostId = machineIdentity()) {
  const checkouts = new VerifiedCheckoutReader({ checkouts: new DrizzleLocalCheckoutDao(database, hostId), verifier: createLocalCheckoutService(database, hostId) });
  return new ProjectGuideSource(createProjectAccess(database), checkouts, new ProjectGuideCatalog(new FsGuideFolderReader()));
}

export function createComprehensionRegistry(database: Database, hostId = machineIdentity()) {
  return new ComprehensionRegistry([createProjectGuideSource(database, hostId), createWorkDocumentSource(database)], [...DOCUMENT_PROFILES, ...SKILL_HUMAN_PROFILES]);
}

export function createComprehensionService(database: Database, options: ComprehensionOptions = {}) {
  const hostId = options.hostId ?? machineIdentity();
  const registry = options.registry ?? createComprehensionRegistry(database, hostId);
  return new ComprehensionService({ registry, dao: new DrizzleComprehensionDao(database), images: new DrizzleComprehensionImageDao(database), agents: createAgentSettingsService(database), projects: createProjectAccess(database), hostId, now: options.now ?? (() => new Date()) });
}

export function createProductionComprehensionController() {
  return new ComprehensionController(createComprehensionService(requireDatabase()));
}

export function createSkillHumanCatalogService(database: Database, hostId = machineIdentity()) {
  return new SkillHumanCatalogService(createProjectGuideSource(database, hostId), new DrizzleComprehensionDao(database));
}

export function createProductionSkillHumanController() {
  return new SkillHumanController(createSkillHumanCatalogService(requireDatabase()));
}

export function createProductionComprehensionImageController() {
  const database = requireDatabase();
  return new ComprehensionImageController({ images: new DrizzleComprehensionImageDao(database), openings: new DrizzleComprehensionDao(database), projects: createProjectAccess(database), registry: createComprehensionRegistry(database) });
}
