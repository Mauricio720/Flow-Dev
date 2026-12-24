import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { SessionControlAuthorization } from "../application/services/terminal/sessionControlAuthorization";
import { SessionInteractionController } from "../controllers/sessionInteractionController";
import { SessionRequestController } from "../controllers/sessionRequestController";
import { SessionTimelineController } from "../controllers/sessionTimelineController";
import { RouteSwitchController } from "../controllers/routeSwitchController";
import { SessionTimelineReader } from "../application/services/terminal/sessionTimelineReader";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase } from "./database/client";
import { requireSql } from "./database/client";
import { DrizzleSessionControlDao } from "./database/dao/terminal/drizzleSessionControlDao";
import { DrizzleIssueClaimDao } from "./database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleSessionTimelineDao } from "./database/dao/terminal/drizzleSessionTimelineDao";
import { DrizzleTerminalExecutionDao } from "./database/dao/terminal/drizzleTerminalExecutionDao";
import { TerminalExecutionReader } from "../application/services/terminal/terminalExecutionReader";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { DrizzleSessionMessageDao } from "./database/dao/terminal/drizzleSessionMessageDao";
import { DrizzleSessionRequestDao } from "./database/dao/terminal/drizzleSessionRequestDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleRouteSwitchDao } from "./database/dao/terminal/drizzleRouteSwitchDao";
import { RouteSwitchService } from "../application/services/terminal/routeSwitchService";
import { createCriteriaController } from "./criteriaComposition";
import type { CriteriaController } from "../controllers/criteriaController";
import type { ChoiceValidation } from "../application/services/terminal/routeSwitchChoice";
import { createRouteSwitchChoiceValidation } from "./routeSwitchChoiceComposition";
import { ConsoleSessionLog, type SessionLog } from "../application/services/terminal/sessionLog";
import type { SecretAnswerSender } from "../application/terminal/secretAnswerTransport";
import { PostgresSecretAnswerSender } from "./database/postgresSecretAnswerSender";
import { createMachineBoundAuthorization } from "./machineComposition";
import { DrizzleWorkMachineDao } from "./database/dao/machines/drizzleWorkMachineDao";
import { machineIdentity } from "./terminal/machineIdentity";

type Database = ReturnType<typeof requireDatabase>;
export type SessionControllers = { interaction: SessionInteractionController; requests: SessionRequestController; routeSwitches: RouteSwitchController; criteria: CriteriaController; timeline: SessionTimelineController };
export type SessionInteractionOverrides = { workAuthorization?: Pick<WorkAuthorization, "requireOperate">; machineBound?: boolean; hostId?: string; repositories?: Pick<RepositoryAccessService, "requireRead">; secretAnswers?: SecretAnswerSender; now?: () => Date; log?: SessionLog; choices?: ChoiceValidation };

export function createSessionControllers(database: Database, overrides: SessionInteractionOverrides = {}): SessionControllers {
  const authorization = overrides.workAuthorization ?? createWorkAuthorization(database);
  const control = new SessionControlAuthorization({ sessions: new DrizzleTerminalSessionDao(database), authorization });
  const machineAuthorization = overrides.machineBound === false ? authorization : createMachineBoundAuthorization(database, { authorization, hostId: overrides.hostId });
  const machineControl = new SessionControlAuthorization({ sessions: new DrizzleTerminalSessionDao(database), authorization: machineAuthorization });
  const requests = new DrizzleSessionRequestDao(database);
  const messages = new DrizzleSessionMessageDao(database);
  const log = overrides.log ?? new ConsoleSessionLog();
  const routeSwitchDao = new DrizzleRouteSwitchDao(database);
  const choices = overrides.choices ?? createRouteSwitchChoiceValidation(database, overrides.now);
  const service = new RouteSwitchService({ routeSwitches: routeSwitchDao, messages, log, now: overrides.now ?? (() => new Date()), choices });
  const routeSwitches = new RouteSwitchController({ control: machineControl, routeSwitches: routeSwitchDao, service, log });
  const interaction = new SessionInteractionController({ control, sendControl: machineControl, messages, controls: new DrizzleSessionControlDao(database), now: overrides.now });
  const execution = new TerminalExecutionReader(new DrizzleTerminalExecutionDao(database));
  const timeline = new SessionTimelineController({ repositories: overrides.repositories ?? createRepositoryAccessService(database), sessions: new DrizzleTerminalSessionDao(database), claims: new DrizzleIssueClaimDao(database), machines: new DrizzleWorkMachineDao(database), hostId: overrides.hostId ?? machineIdentity(), requests, expireUnconfirmed: (scope, now) => execution.expireUnconfirmed(scope, now), reader: new SessionTimelineReader(new DrizzleSessionTimelineDao(database)), now: overrides.now });
  const criteria = createCriteriaController({ database, control: machineControl, messages, log, now: overrides.now });
  return { interaction, requests: new SessionRequestController({ control: machineControl, requests, secretAnswers: overrides.secretAnswers, now: overrides.now }), routeSwitches, criteria, timeline };
}

export function createProductionSessionControllers() {
  return createSessionControllers(requireDatabase(), { secretAnswers: new PostgresSecretAnswerSender(requireSql()) });
}
