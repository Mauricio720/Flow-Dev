import type { MachineClaim, WorkMachineDao } from "../../database/dao/workMachineDao";

export class WorkMachineClaims {
  constructor(private readonly machines: Pick<WorkMachineDao, "claim" | "releaseUnused">) {}

  async during<T>(claim: MachineClaim, work: () => Promise<T>): Promise<T> {
    const result = await this.machines.claim(claim);
    try {
      return await work();
    } catch (error) {
      if (result.claimed) await this.machines.releaseUnused({ taskId: claim.taskId, hostId: claim.hostId }).catch(() => false);
      throw error;
    }
  }
}
