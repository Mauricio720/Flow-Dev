import { AgentAccountController } from "../controllers/agentAccountController";
import { AgentAccountService } from "../application/services/agent-accounts/agentAccountService";
import { DrizzleAgentAccountDao } from "./database/dao/agent-accounts/drizzleAgentAccountDao";
import { requireDatabase } from "./database/client";
import { machineIdentity } from "./terminal/machineIdentity";
import { FileAgentAccountHome } from "./agents/fileAgentAccountHome";
import { CliAgentLoginInspector } from "./agents/cliAgentLoginInspector";
import { PathToolLocator } from "./terminal/pathToolLocator";
import { LocalCodexCatalogProbe } from "./terminal/codex/codexCatalogProbe";
import { AppServerCodexCatalogTransport } from "./terminal/codex/codexCatalogTransport";
import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { WorkAccountService } from "../application/services/agent-accounts/workAccountService";
import { DrizzleTaskAgentAccountDao } from "./database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import type { Database } from "./database/client";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { WorkAccountController } from "../controllers/workAccountController";
import { AccountCandidatePicker } from "../application/services/agent-accounts/accountCandidatePicker";
import { AccountCandidateSource } from "../application/services/agent-accounts/accountCandidateSource";
import { WorkAccountOpening } from "../application/services/agent-accounts/workAccountOpening";
import { DrizzleUsageLimitsDao } from "./database/dao/usage-limits/drizzleUsageLimitsDao";
import { DrizzleSessionHostDao } from "./database/dao/terminal/drizzleSessionHostDao";
import { AccountFailoverController } from "../controllers/accountFailoverController";
import { AccountFailoverService } from "../application/services/agent-accounts/accountFailoverService";
import { DrizzleAccountFailoverDao } from "./database/dao/agent-accounts/drizzleAccountFailoverDao";
import { createMachineBoundAuthorization } from "./machineComposition";

export function createProductionAgentAccountService() {
  const env = process.env;
  const tools = new PathToolLocator(env);
  return new AgentAccountService({ accounts: new DrizzleAgentAccountDao(requireDatabase()), home: new FileAgentAccountHome(env), inspector: new CliAgentLoginInspector(tools, env), codexProbe: accountCodexProbe(tools, env), hostId: machineIdentity() });
}

function accountCodexProbe(tools: PathToolLocator, env: NodeJS.ProcessEnv) {
  return new LocalCodexCatalogProbe({ tools, transport: (binary, input) => new AppServerCodexCatalogTransport({ binary, env, codexHome: input?.codexHome }) });
}

export function createProductionAgentAccountController() {
  return new AgentAccountController(createProductionAgentAccountService());
}

type WorkAccountOptions = { hostId: string; env?: NodeJS.ProcessEnv; now?: () => Date };

export function createWorkAccountService(database: Database, authorization: Pick<WorkAuthorization, "requireRead" | "requireOperate">, options: WorkAccountOptions) {
  const accounts = new DrizzleAgentAccountDao(database);
  const { hostId, env = process.env } = options;
  const machineAuthorization = createMachineBoundAuthorization(database, { hostId, authorization });
  return new WorkAccountService({ choices: new DrizzleTaskAgentAccountDao(database), accounts, home: new FileAgentAccountHome(env), authorization, machineAuthorization, hostId, opening: createWorkAccountOpening(database, accounts, options) });
}

function createWorkAccountOpening(database: Database, accounts: DrizzleAgentAccountDao, options: WorkAccountOptions) {
  const source = new AccountCandidateSource({ accounts, limits: new DrizzleUsageLimitsDao(database), hosts: new DrizzleSessionHostDao(database), hostId: options.hostId });
  return new WorkAccountOpening({ failover: new DrizzleAccountFailoverDao(database), source, picker: new AccountCandidatePicker(), now: options.now ?? (() => new Date()) });
}

export function createProductionWorkAccountController() {
  const database = requireDatabase();
  const hostId = machineIdentity();
  return new WorkAccountController(createWorkAccountService(database, createWorkAuthorization(database), { hostId }));
}

type FailoverOverrides = { hostId?: string; authorization?: Pick<WorkAuthorization, "requireRead" | "requireOperate"> };

export function createAccountFailoverService(database: Database, overrides: FailoverOverrides = {}) {
  return new AccountFailoverService({ failover: new DrizzleAccountFailoverDao(database), tasks: new DrizzleTaskAgentAccountDao(database), authorization: createMachineBoundAuthorization(database, overrides) });
}

export function createProductionAccountFailoverController() {
  const database = requireDatabase();
  return new AccountFailoverController(createAccountFailoverService(database));
}
