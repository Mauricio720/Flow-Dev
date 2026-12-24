import { eq } from "drizzle-orm";
import type { MachineClaim } from "../../../../application/database/dao/workMachineDao";
import { machineName } from "../../../../application/services/machines/machineName";
import { TaskError } from "../../../../application/services/tasks/taskErrors";
import type { Database } from "../../client";
import { taskMachines } from "../../schema";

export async function claimOrCheckMachine(database: Database, claim: MachineClaim) {
  const inserted = await database.insert(taskMachines).values({ taskId: claim.taskId, hostId: claim.hostId, assignedBy: claim.actorId }).onConflictDoNothing().returning({ taskId: taskMachines.taskId });
  const [machine] = await database.select().from(taskMachines).where(eq(taskMachines.taskId, claim.taskId)).for("share").limit(1);
  if (!machine) throw new Error("Work machine claim disappeared");
  if (machine.hostId !== claim.hostId) throw new TaskError("work_on_other_machine", { machine: machineName(machine.hostId, claim.hostId) });
  return { claimed: inserted.length > 0 };
}
