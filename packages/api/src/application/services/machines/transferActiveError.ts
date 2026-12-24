import { TaskError } from "../tasks/taskErrors";
import type { TransferBlocker } from "./transferTypes";

export function transferActiveError(input: { machine: string; blockers: TransferBlocker[]; forceable: boolean }) {
  const sessions = input.blockers.every((blocker) => blocker.kind === "session");
  const blockers = [...new Set(input.blockers.map((blocker) => blocker.label))].join(", ");
  return new TaskError("machine_transfer_active", { machine: input.machine, blockers, sessions: String(sessions), forceable: String(input.forceable) });
}
