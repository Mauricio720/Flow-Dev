import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { MachineBoundAuthorization } from "../application/services/machines/machineBoundAuthorization";
import { ConsoleWorkMachineLog } from "../application/services/machines/workMachineLog";
import { DrizzleWorkMachineDao } from "./database/dao/machines/drizzleWorkMachineDao";
import type { Database } from "./database/client";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { machineIdentity } from "./terminal/machineIdentity";

export function createMachineBoundAuthorization(database: Database, overrides: { hostId?: string; authorization?: Pick<WorkAuthorization, "requireOperate"> & Partial<Pick<WorkAuthorization, "requireRead">> } = {}) {
  const fallback = createWorkAuthorization(database);
  const authorization = overrides.authorization;
  const composed = { requireOperate: authorization?.requireOperate.bind(authorization) ?? fallback.requireOperate.bind(fallback), requireRead: authorization?.requireRead?.bind(authorization) ?? fallback.requireRead.bind(fallback) };
  return new MachineBoundAuthorization(composed, new DrizzleWorkMachineDao(database), overrides.hostId ?? machineIdentity(), new ConsoleWorkMachineLog());
}
