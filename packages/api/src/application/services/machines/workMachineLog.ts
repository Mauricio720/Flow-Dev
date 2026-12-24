export type WorkMachineClaimedEvent = { taskId: string; hostId: string; actorId: string | null };
export type WorkMachineRefusedEvent = { taskId: string; hostId: string; action: string };

export type WorkMachineTransferredEvent = { taskId: string; fromHostId: string; hostId: string; actorId: string; forced: boolean; withoutRemote: boolean; endedSessions: number };
export type WorkMachineTransferRefusedEvent = { taskId: string; hostId: string; actorId: string; reason: string };

export interface WorkMachineLog {
  claimed(event: WorkMachineClaimedEvent): void;
  refused(event: WorkMachineRefusedEvent): void;
}

export interface WorkTransferLog {
  transferred(event: WorkMachineTransferredEvent): void;
  transferRefused(event: WorkMachineTransferRefusedEvent): void;
}

export class ConsoleWorkMachineLog implements WorkMachineLog, WorkTransferLog {
  claimed(event: WorkMachineClaimedEvent) {
    console.info("[work_machine.claimed]", JSON.stringify(event));
  }

  refused(event: WorkMachineRefusedEvent) {
    console.warn("[work_machine.refused]", JSON.stringify(event));
  }

  transferred(event: WorkMachineTransferredEvent) {
    console.info("[work_machine.transferred]", JSON.stringify(event));
  }

  transferRefused(event: WorkMachineTransferRefusedEvent) {
    console.warn("[work_machine.transfer_refused]", JSON.stringify(event));
  }
}
