import { describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import { mapTaskError } from "../../../controllers/taskErrorMapper";
import { TaskError } from "../tasks/taskErrors";

describe("automation error mapping", () => {
  it.each([
    ["automation_changed", "CONFLICT", "A automação mudou. Veja o estado atual."],
    ["automation_stage_started", "CONFLICT", "Esta etapa já começou."],
    ["automation_running", "CONFLICT", "A automação está conduzindo este trabalho. Pause ou cancele para agir à mão."],
    ["automation_active", "CONFLICT", "Já existe uma automação ativa neste trabalho."],
    ["automation_unavailable", "PRECONDITION_FAILED", "O trabalho ainda não pode ser automatizado."],
    ["automation_config_invalid", "BAD_REQUEST", "Configuração inválida."],
  ] as const)("maps %s to its public status and message", (reason, code, message) => {
    try { mapTaskError(new TaskError(reason, { message })); } catch (error) {
      expect(error).toBeInstanceOf(TRPCError);
      expect(error).toMatchObject({ code, message });
    }
  });
});
