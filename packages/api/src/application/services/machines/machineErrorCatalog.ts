import type { RemoteFailure } from "../../worktrees/remoteBranch";
import { TaskError, type TaskErrorReason } from "../tasks/taskErrors";

export const REMOTE_FAILURE_TEXT: Record<RemoteFailure, string> = { no_network: "sem rede", no_permission: "sem permissão", timeout: "tempo esgotado", git_failed: "falha do git" };

const CONFLICT_REASONS = ["machine_transfer_active", "machine_changed"] satisfies TaskErrorReason[];
const UNKNOWN_MACHINE = "outra máquina";

type Details = Record<string, string>;

function activeMessage(details: Details) {
  const machine = details.machine ?? UNKNOWN_MACHINE;
  if (details.sessions === "true") return `Há uma sessão aberta em ${machine}. Encerre-a antes de trazer o trabalho.`;
  return `Há trabalho em andamento em ${machine} (${details.blockers ?? ""}). Encerre-o antes de trazer o trabalho.`;
}

const MACHINE_MESSAGES: Partial<Record<string, (details: Details) => string>> = {
  work_on_other_machine: (details) => `Este trabalho está em ${details.machine ?? UNKNOWN_MACHINE}. Traga-o para esta máquina antes de agir.`,
  machine_remote_unavailable: (details) => `Não foi possível consultar a branch no GitHub: ${details.reason ?? REMOTE_FAILURE_TEXT.git_failed}.`,
  machine_transfer_active: activeMessage,
  machine_changed: (details) => `O trabalho agora está em ${details.machine ?? UNKNOWN_MACHINE}. Confira e tente de novo.`,
  machine_branch_missing: (details) => `A branch ${details.branch ?? "da issue"} não está no GitHub. Confirme para trazer o trabalho sem ela.`,
  machine_branch_diverged: (details) => `A pasta ${details.path ?? "do trabalho"} não pode ser atualizada: ela divergiu do GitHub ou tem mudanças sem commit. Ajuste essa pasta e tente de novo.`,
};

export function remoteUnavailableError(reason: RemoteFailure) {
  return new TaskError("machine_remote_unavailable", { reason: REMOTE_FAILURE_TEXT[reason] });
}

export function machineErrorCode(reason: string) {
  if ((CONFLICT_REASONS as string[]).includes(reason)) return "CONFLICT" as const;
  return MACHINE_MESSAGES[reason] ? "PRECONDITION_FAILED" as const : undefined;
}

export function machineMessage(reason: string, details: Details = {}) {
  return MACHINE_MESSAGES[reason]?.(details);
}
