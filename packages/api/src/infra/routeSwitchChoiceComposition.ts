import type { ChoiceValidation } from "../application/services/terminal/routeSwitchChoice";
import { HeartbeatSessionServiceStatus } from "../application/services/terminal/sessionServiceStatus";
import type { Database } from "./database/client";
import { DrizzleAgentAccountDao } from "./database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleSessionHostDao } from "./database/dao/terminal/drizzleSessionHostDao";
import { DrizzleTaskAgentAccountDao } from "./database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { REGISTERED_SESSION_AGENTS } from "./registeredSessionAgents";
import { FileAgentAccountHome } from "./agents/fileAgentAccountHome";
import { machineIdentity } from "./terminal/machineIdentity";

export function createRouteSwitchChoiceValidation(database: Database, now: () => Date = () => new Date(), hostId = machineIdentity()): ChoiceValidation {
  const env = process.env;
  const catalog = new HeartbeatSessionServiceStatus({ hosts: new DrizzleSessionHostDao(database), hostId, now, choices: new DrizzleTaskAgentAccountDao(database), accounts: new DrizzleAgentAccountDao(database), home: new FileAgentAccountHome(env) });
  return { agents: REGISTERED_SESSION_AGENTS, catalog };
}
