import type { TransferBlocker } from "../../services/machines/transferTypes";

export type WorkTransferInput = { taskId: string; destinationHostId: string; actorId: string; version: number; force: boolean };
export type WorkNoticeFacts = { interruptedSessions: boolean; accountsElsewhere: boolean };

export type TransferOutcome =
  | { kind: "transferred"; version: number; fromHostId: string; forced: boolean; endedSessions: number }
  | { kind: "already_here"; version: number }
  | { kind: "changed"; hostId: string | null }
  | { kind: "active"; hostId: string; blockers: TransferBlocker[]; forceable: boolean };

export interface WorkTransferDao {
  transfer(input: WorkTransferInput): Promise<TransferOutcome>;
  blockers(taskId: string): Promise<TransferBlocker[]>;
  noticeFacts(input: { taskId: string; destinationHostId: string }): Promise<WorkNoticeFacts>;
}
