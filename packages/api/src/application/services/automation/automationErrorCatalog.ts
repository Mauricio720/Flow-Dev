import type { TaskErrorReason } from "../tasks/taskErrors";

const AUTOMATION_ERRORS: Record<string, { code: "CONFLICT" | "PRECONDITION_FAILED" | "BAD_REQUEST"; message: string }> = {
  automation_changed: { code: "CONFLICT", message: "A automação mudou. Veja o estado atual." },
  automation_stage_started: { code: "CONFLICT", message: "Esta etapa já começou." },
  automation_running: { code: "CONFLICT", message: "A automação está conduzindo este trabalho. Pause ou cancele para agir à mão." },
  automation_active: { code: "CONFLICT", message: "Já existe uma automação ativa neste trabalho." },
  automation_unavailable: { code: "PRECONDITION_FAILED", message: "" },
  automation_config_invalid: { code: "BAD_REQUEST", message: "" },
};

export function automationErrorCode(reason: string) {
  return AUTOMATION_ERRORS[reason]?.code;
}

export function automationMessage(reason: TaskErrorReason, fieldErrors?: Record<string, string>) {
  const entry = AUTOMATION_ERRORS[reason];
  if (!entry) return undefined;
  if (reason === "automation_unavailable" || reason === "automation_config_invalid") return fieldErrors?.message ?? "Não foi possível validar a automação.";
  return entry.message;
}
