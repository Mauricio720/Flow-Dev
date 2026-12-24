import { formatMoment } from "@/lib/tasks/formatMoment";
import { trpcData } from "@/lib/trpc/error";
import type { MachineView, TransferConfirmation, TransferFailure, TransferPreview } from "./machineContract";
import { ACCOUNTS_RESET_NOTICE, INTERRUPTED_NOTICE, TRANSFER_FAILED, WORKTREE_SWITCH_NOTICE, busyWorkBlock, openSessionBlock, silentOwnerNotice, silentOwnerStopNotice, uncommittedNotice } from "./machineCopy";

const SITUATIONAL_NOTICES: Record<TransferPreview["notices"][number], string> = { interrupted_sessions: INTERRUPTED_NOTICE, switches_to_worktree: WORKTREE_SWITCH_NOTICE, accounts_reset: ACCOUNTS_RESET_NOTICE };

export const workElsewhere = (machine: MachineView) => machine.state === "other";

export function transferNotices({ owner, notices }: TransferPreview) {
  return [uncommittedNotice(owner.name), ...notices.map((notice) => SITUATIONAL_NOTICES[notice])];
}

export function silentOwnerWarning({ owner, forceable }: TransferPreview) {
  return forceable ? silentOwnerNotice(owner.name, owner.lastSeenAt ? formatMoment(owner.lastSeenAt) : null) : null;
}

export function silentOwnerStopHint({ owner }: TransferPreview) {
  return owner.online ? null : silentOwnerStopNotice(owner.name);
}

export function activeWorkBlock({ owner, blockers, forceable }: TransferPreview) {
  if (blockers.length === 0 || forceable) return null;
  if (blockers.every((blocker) => blocker.kind === "session")) return openSessionBlock(owner.name);
  return busyWorkBlock(owner.name, [...new Set(blockers.map((blocker) => blocker.label))].join(", "));
}

export function requiredConfirmations({ forceable, branch }: TransferPreview): TransferConfirmation[] {
  const force: TransferConfirmation[] = forceable ? ["force"] : [];
  return branch.remote === "missing" ? [...force, "withoutRemote"] : force;
}

export function canConfirmTransfer(preview: TransferPreview, accepted: readonly TransferConfirmation[]) {
  if (!preview.destination.checkoutReady || activeWorkBlock(preview)) return false;
  return requiredConfirmations(preview).every((confirmation) => accepted.includes(confirmation));
}

export function transferFailure(error: unknown): TransferFailure {
  const data = trpcData(error);
  if (error instanceof Error && data && "reason" in data) return { reason: String(data.reason), message: error.message };
  return { reason: null, message: TRANSFER_FAILED };
}
