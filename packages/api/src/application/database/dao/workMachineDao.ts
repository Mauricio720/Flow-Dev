export type WorkMachineRecord = { taskId: string; hostId: string; version: number };
export type MachineClaim = { taskId: string; hostId: string; actorId: string | null };

export interface WorkMachineDao {
  find(taskId: string): Promise<WorkMachineRecord | null>;
  claim(claim: MachineClaim): Promise<{ claimed: boolean }>;
  releaseUnused(input: { taskId: string; hostId: string }): Promise<boolean>;
}
