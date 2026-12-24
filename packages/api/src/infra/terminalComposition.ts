import { LocalCheckoutService } from "../application/services/projects/localCheckoutService";
import { createWorkNotificationRecorderFor } from "./workNotificationComposition";
import { TerminalAttachmentService } from "../application/services/terminal/terminalAttachmentService";
import { SessionAttachmentDelivery } from "../application/services/terminal/sessionAttachmentDelivery";
import { IssueImageSelector } from "../application/services/terminal/issueImageSelector";
import { ConsoleTerminalLog } from "../application/services/terminal/terminalLaunchLog";
import { HeartbeatSessionServiceStatus } from "../application/services/terminal/sessionServiceStatus";
import { TerminalOpenGuard } from "../application/services/terminal/terminalOpenGuard";
import { PublishedCodexCatalog } from "../application/services/terminal/publishedCodexCatalog";
import type { SessionContextBuilder } from "../application/terminal/sessionContext";
import type { ToolLocator } from "../application/terminal/toolLocator";
import { ConsolePlanLog } from "../application/services/tasks-set/planLog";
import { TaskSetLoader } from "../application/services/tasks-set/taskSetLoader";
import { SessionPurposeResolver } from "../application/services/terminal/sessionPurpose";
import { SessionLauncher } from "../application/services/terminal/sessionLauncher";
import type { SessionAgent } from "../application/terminal/sessionAgentCatalog";
import { TerminalSessionController } from "../controllers/terminalSessionController";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase } from "./database/client";
import { DrizzleAccessDao } from "./database/dao/drizzleAccessDao";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";
import { DrizzleExecutionPlanDao } from "./database/dao/plans/drizzleExecutionPlanDao";
import { DrizzleSessionControlDao } from "./database/dao/terminal/drizzleSessionControlDao";
import { REGISTERED_SESSION_AGENTS } from "./registeredSessionAgents";
import { DrizzleLocalCheckoutDao } from "./database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { DrizzleSessionHostDao } from "./database/dao/terminal/drizzleSessionHostDao";
import { DrizzleRecentSessionChoiceDao } from "./database/dao/terminal/drizzleRecentSessionChoiceDao";
import { DrizzleTerminalAttachmentDao } from "./database/dao/terminal/drizzleTerminalAttachmentDao";
import { DrizzleTerminalIssueImageDao } from "./database/dao/terminal/drizzleTerminalIssueImageDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { DiskAttachmentFileStore } from "./terminal/diskAttachmentFileStore";
import { FileSessionContextBuilder } from "./terminal/fileSessionContextBuilder";
import { ExecGitCheckoutInspector } from "./terminal/execGitCheckoutInspector";
import { terminalPorts } from "./terminal/terminalPorts";
import { machineIdentity } from "./terminal/machineIdentity";
import type { CodexCatalogProbe } from "../application/terminal/codexCatalogProbe";
import { createSessionFolderService } from "./worktreeComposition";
import { WorkAccountResolution } from "../application/services/agent-accounts/workAccountResolution";
import { createWorkAccountService } from "./agentAccountComposition";
import { DrizzleAgentAccountDao } from "./database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleTaskAgentAccountDao } from "./database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { FileAgentAccountHome } from "./agents/fileAgentAccountHome";
import { WorkMachineClaims } from "../application/services/machines/workMachineClaims";
import { DrizzleWorkMachineDao } from "./database/dao/machines/drizzleWorkMachineDao";
import { ConsoleWorkMachineLog } from "../application/services/machines/workMachineLog";
import { createMachineBoundAuthorization } from "./machineComposition";

type Database = ReturnType<typeof requireDatabase>;
export type TerminalOverrides = { tools?: ToolLocator; context?: SessionContextBuilder; env?: NodeJS.ProcessEnv; now?: () => Date; hostId?: string; workAuthorization?: ReturnType<typeof createWorkAuthorization>; agents?: ReadonlySet<SessionAgent>; codexProbe?: CodexCatalogProbe; resolveAccount?: (input: { taskId: string; agent: "claude" | "codex"; actorId: string; model?: string | null }) => Promise<string | null> };

export function createTerminalController(database: Database, overrides: TerminalOverrides = {}) {
  return composeTerminal(database, overrides).controller;
}

export function createTerminalLauncher(database: Database, overrides: TerminalOverrides = {}) {
  return composeTerminal(database, overrides).launcher;
}

function composeTerminal(database: Database, overrides: TerminalOverrides = {}) {
  const env = overrides.env ?? process.env;
  const projects = new DrizzleProjectDao(database);
  const hostId = overrides.hostId ?? machineIdentity();
  const checkouts = new DrizzleLocalCheckoutDao(database, hostId);
  const verifier = new LocalCheckoutService({ checkouts, inspector: new ExecGitCheckoutInspector(), projects, permissions: new DrizzleAccessDao(database) });
  const ports = terminalPorts(env);
  const context = overrides.context ?? new FileSessionContextBuilder(env);
  const log = new ConsoleTerminalLog();
  const now = overrides.now ?? (() => new Date());
  const service = new HeartbeatSessionServiceStatus({ hosts: new DrizzleSessionHostDao(database), hostId, now, choices: new DrizzleTaskAgentAccountDao(database), accounts: new DrizzleAgentAccountDao(database), home: new FileAgentAccountHome(env) });
  const codexProbe = overrides.codexProbe ?? new PublishedCodexCatalog(service, now);
  const guard = new TerminalOpenGuard({ env, checkouts, verifier, tools: overrides.tools ?? ports.tools, context, service, log, codexProbe });
  const issueImages = new IssueImageSelector(new DrizzleTerminalIssueImageDao(database));
  const attachments = new DrizzleTerminalAttachmentDao(database);
  const files = new DiskAttachmentFileStore(env);
  const delivery = new SessionAttachmentDelivery({ attachments, issueImages, files });
  const sessions = new DrizzleTerminalSessionDao(database, createWorkNotificationRecorderFor(database));
  const authorization = createMachineBoundAuthorization(database, { hostId, authorization: overrides.workAuthorization ?? createWorkAuthorization(database) });
  const accountResolution = new WorkAccountResolution(createWorkAccountService(database, authorization, { hostId, env, now }));
  const purposes = createPurposeResolver(database, overrides, service);
  const folders = createSessionFolderService(database);
  const launcher = new SessionLauncher({ sessions, projects, guard, delivery, context, hostId, log, purposes, folders, resolveAccount: overrides.resolveAccount ?? ((input) => accountResolution.resolve(input)) });
  const machineClaims = new WorkMachineClaims(new DrizzleWorkMachineDao(database, new ConsoleWorkMachineLog()));
  const controller = new TerminalSessionController({ authorization, hostId, machineClaims, sessions, purposes, projects, guard, issueImages, delivery, cleanup: new TerminalAttachmentService({ authorization, plannings: sessions, attachments, files, log }), launcher, folders });
  return { controller, launcher };
}

function createPurposeResolver(database: Database, overrides: TerminalOverrides, catalog: HeartbeatSessionServiceStatus) {
  const taskSets = new DrizzleTaskSetReadDao(database);
  const log = new ConsolePlanLog();
  const hostId = overrides.hostId ?? machineIdentity();
  return new SessionPurposeResolver({ specs: taskSets, loader: new TaskSetLoader(taskSets, log), plans: new DrizzleExecutionPlanDao(database), controls: new DrizzleSessionControlDao(database), agents: overrides.agents ?? REGISTERED_SESSION_AGENTS, catalog, recentChoices: new DrizzleRecentSessionChoiceDao(database), log, now: overrides.now ?? (() => new Date()) });
}

export function createProductionTerminalController() {
  return createTerminalController(requireDatabase());
}
