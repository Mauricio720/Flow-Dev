export type SuccessionOldStatus = "ended" | "launch_failed";

export type SuccessorFields = { id: string; requestKey: string; agentAccountId: string | null };

export type SucceedInput = { oldSessionId: string; oldStatus: SuccessionOldStatus; reason: string; at: Date; successor: SuccessorFields };

export type SucceedResult = { successorId: string } | "already_succeeded";

export interface SessionSuccessionDao {
  succeed(input: SucceedInput): Promise<SucceedResult>;
}
