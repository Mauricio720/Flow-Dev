import { eq } from "drizzle-orm";
import type { MachineClaim, WorkMachineDao } from "../../../../application/database/dao/workMachineDao";
import type { WorkMachineLog } from "../../../../application/services/machines/workMachineLog";
import type { Database } from "../../client";
import { taskMachines, taskManualTestGuides, taskPublications, taskReviewCycles, taskSessionPlanRuns, taskSessionPlans, taskTerminalSessions } from "../../schema";
import { claimOrCheckMachine } from "./claimOrCheckMachine";

export class DrizzleWorkMachineDao implements WorkMachineDao {
  constructor(private readonly database: Database, private readonly log?: WorkMachineLog) {}

  async find(taskId: string) {
    const [row] = await this.database.select({ taskId: taskMachines.taskId, hostId: taskMachines.hostId, version: taskMachines.version }).from(taskMachines).where(eq(taskMachines.taskId, taskId)).limit(1);
    return row ?? null;
  }

  async claim(claim: MachineClaim) {
    const result = await this.database.transaction((tx) => claimOrCheckMachine(tx as unknown as Database, claim));
    if (result.claimed) this.log?.claimed(claim);
    return result;
  }

  async releaseUnused(input: { taskId: string; hostId: string }) {
    return this.database.transaction(async (tx) => {
      const database = tx as unknown as Database;
      const [machine] = await database.select().from(taskMachines).where(eq(taskMachines.taskId, input.taskId)).for("update").limit(1);
      if (!machine || machine.hostId !== input.hostId || await hasStartedWork(database, input.taskId)) return false;
      const removed = await database.delete(taskMachines).where(eq(taskMachines.taskId, input.taskId)).returning({ taskId: taskMachines.taskId });
      return removed.length > 0;
    });
  }
}

async function hasStartedWork(database: Database, taskId: string) {
  const [run] = await database.select({ id: taskSessionPlanRuns.id }).from(taskSessionPlanRuns).innerJoin(taskSessionPlans, eq(taskSessionPlans.id, taskSessionPlanRuns.planId)).where(eq(taskSessionPlans.taskId, taskId)).limit(1);
  if (run) return true;
  const tables = [taskTerminalSessions, taskReviewCycles, taskPublications, taskManualTestGuides] as const;
  for (const table of tables) {
    const [row] = await database.select({ taskId: table.taskId }).from(table).where(eq(table.taskId, taskId)).limit(1);
    if (row) return true;
  }
  return false;
}
