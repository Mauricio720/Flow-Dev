import { UsageLimitsController } from "../controllers/usageLimitsController";
import { UsageLimitsService } from "../application/services/usage-limits/usageLimitsService";
import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { DrizzleAgentAccountDao } from "./database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleTaskAgentAccountDao } from "./database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { DrizzleSessionHostDao } from "./database/dao/terminal/drizzleSessionHostDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleUsageLimitsDao } from "./database/dao/usage-limits/drizzleUsageLimitsDao";
import { requireDatabase, type Database } from "./database/client";
import { machineIdentity } from "./terminal/machineIdentity";

export function createUsageLimitsService(database: Database, authorization: Pick<WorkAuthorization, "requireOperate">, hostId: string) {
  return new UsageLimitsService({ limits: new DrizzleUsageLimitsDao(database), accounts: new DrizzleAgentAccountDao(database), choices: new DrizzleTaskAgentAccountDao(database), hosts: new DrizzleSessionHostDao(database), sessions: new DrizzleTerminalSessionDao(database), authorization, hostId });
}

export function createProductionUsageLimitsController() {
  const database = requireDatabase();
  return new UsageLimitsController(createUsageLimitsService(database, createWorkAuthorization(database), machineIdentity()));
}
