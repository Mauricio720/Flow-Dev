import { AutomationService } from "../application/services/automation/automationService";
import { writeAutomationLog } from "../application/services/automation/automationLog";
import { automationDefaults } from "../application/services/automation/automationDefaults";
import { AutomationSituationReader } from "../application/services/automation/automationSituation";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { SessionControlAuthorization } from "../application/services/terminal/sessionControlAuthorization";
import { createAutomationChecks, type AutomationCheckOverrides } from "./automationChecksComposition";
import { createMachineBoundAuthorization } from "./machineComposition";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { requireDatabase, type Database } from "./database/client";
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";
import { DrizzleAutomationSituationDao } from "./database/dao/automation/drizzleAutomationSituationDao";
import { createWorkCodeService } from "./workCodeComposition";
import { createMapSituation } from "./mapSituationComposition";
import { machineIdentity } from "./terminal/machineIdentity";
import { createReviewService } from "./reviewComposition";
import { createRegressionService } from "./regressionComposition";
import { createPublicationService } from "./publicationComposition";
import { AutomationController } from "../controllers/automationController";
import { createAutomationRouter } from "../routers/automation";
import { AutomationCriteriaStart } from "../application/services/automation/automationCriteriaStart";
import { CriteriaService } from "../application/services/terminal/criteriaService";
import { DrizzleCriteriaDao } from "./database/dao/terminal/drizzleCriteriaDao";
import { DrizzleSessionMessageDao } from "./database/dao/terminal/drizzleSessionMessageDao";
import { ConsoleSessionLog } from "../application/services/terminal/sessionLog";
import { users } from "./database/schema";
import { eq } from "drizzle-orm";
import { createPlanRunService } from "./planRunComposition";
import { automationPlanControls } from "./automationPlanControls";
import { TaskSetLoader } from "../application/services/tasks-set/taskSetLoader";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";

type AutomationOverrides = Partial<AutomationCheckOverrides> & { authorization?: Pick<WorkAuthorization, "requireOperate" | "requireRead"> };

export function createAutomationController(database: Database, overrides: AutomationOverrides = {}) {
  const hostId = overrides.hostId ?? machineIdentity();
  const authorization = createMachineBoundAuthorization(database, { hostId, authorization: overrides.authorization ?? createWorkAuthorization(database) });
  const stageOverrides = { ...overrides, hostId };
  const situations = new AutomationSituationReader(new DrizzleAutomationSituationDao(database), createWorkCodeService(database, hostId), new TaskSetLoader(new DrizzleTaskSetReadDao(database)), createMapSituation(database, hostId));
  const review = createReviewService(database, stageOverrides);
  const regression = createRegressionService(database, stageOverrides);
  const publication = createPublicationService(database, stageOverrides);
  const plan = createPlanRunService(database, stageOverrides);
  const service = new AutomationService({ automations: new DrizzleAutomationDao(database), situations, ...createAutomationChecks(database, stageOverrides), authorization, hostId, plan: automationPlanControls(database, plan), log: writeAutomationLog, defaults: async ({ taskId, projectId, route, previous }) => {
    const [reviewView, regressionView, publicationView] = await Promise.all([review.get({ taskId }), regression.get({ taskId, projectId }), publication.stage({ taskId, projectId })]);
    return automationDefaults({ previous, route: route === "direct" ? "direct_execution" : "tech_spec", review: Promise.resolve(reviewView.defaults), regression: Promise.resolve(regressionView.defaults), publication: Promise.resolve({ choice: publicationView.defaults.choice, baseBranch: publicationView.defaults.baseBranch }) });
  } });
  const criteriaDao = new DrizzleCriteriaDao(database);
  const criteriaService = new CriteriaService({ criteria: criteriaDao, messages: new DrizzleSessionMessageDao(database), capture: async () => undefined, log: new ConsoleSessionLog(), now: () => new Date() });
  const control = new SessionControlAuthorization({ sessions: new DrizzleTerminalSessionDao(database), authorization });
  const criteriaStart = new AutomationCriteriaStart({ criteria: criteriaDao, criteriaService, automation: service, sessionStatus: async (scope) => (await control.requireOwnActive(scope, "automation.start")).status });
  return new AutomationController({ service, criteriaStart, operatorName: operatorNames(database) });
}

function operatorNames(database: Database) {
  return async (userId: string) => {
    const [user] = await database.select({ name: users.name, displayName: users.displayName }).from(users).where(eq(users.id, userId)).limit(1);
    return user?.displayName ?? user?.name ?? userId;
  };
}

export function createProductionAutomationRouter() { return createAutomationRouter(() => createAutomationController(requireDatabase())); }
