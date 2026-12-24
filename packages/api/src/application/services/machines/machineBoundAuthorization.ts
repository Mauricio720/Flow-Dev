import type { WorkMachineDao } from "../../database/dao/workMachineDao";
import type { WorkAuthorization, OperateOptions, WorkReadInput, WorkScope } from "../assigned-issues/workAuthorization";
import type { WorkMachineLog } from "./workMachineLog";
import { machineName } from "./machineName";
import { TaskError } from "../tasks/taskErrors";

export class MachineBoundAuthorization {
  constructor(private readonly authorization: Pick<WorkAuthorization, "requireOperate" | "requireRead">, private readonly machines: Pick<WorkMachineDao, "find">, private readonly hostId: string, private readonly log: WorkMachineLog) {}

  requireRead(input: WorkReadInput) {
    return this.authorization.requireRead(input);
  }

  requireOperate(input: WorkReadInput, options: OperateOptions = {}) {
    return this.authorize(input, options, true);
  }

  requireOperateWithoutLog(input: WorkReadInput, options: OperateOptions = {}) {
    return this.authorize(input, options, false);
  }

  private async authorize(input: WorkReadInput, options: OperateOptions, logRefusal: boolean): Promise<WorkScope> {
    const scope = await this.authorization.requireOperate(input, options);
    const machine = await this.machines.find(input.taskId);
    if (!machine || machine.hostId === this.hostId) return scope;
    const name = machineName(machine.hostId, this.hostId);
    if (logRefusal) this.log.refused({ taskId: input.taskId, hostId: machine.hostId, action: options.action ?? "operate" });
    throw new TaskError("work_on_other_machine", { machine: name });
  }
}
