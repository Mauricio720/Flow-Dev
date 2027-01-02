import { describe, expect, it } from "vitest";
import { mapTaskError } from "./taskErrorMapper";
import { TaskError } from "../application/services/tasks/taskErrors";

const MAP_ERRORS = [
  ["map_guide_invalid", "BAD_REQUEST", "Esta ligação não está disponível no catálogo atual."],
  ["map_decision_conflict", "CONFLICT", "A proposta mudou. Confira o estado atual antes de decidir."],
  ["map_proposal_outdated", "CONFLICT", "A proposta está desatualizada. Gere uma nova proposta antes de continuar."],
  ["map_reconciliation_incomplete", "PRECONDITION_FAILED", "Decida todos os alvos antes de concluir a atualização do mapa."],
] as const;

function mappedError(reason: (typeof MAP_ERRORS)[number][0]) {
  try {
    mapTaskError(new TaskError(reason));
  } catch (error) {
    return error;
  }
}

describe("task map errors", () => {
  it.each(MAP_ERRORS)("maps %s to %s with a Portuguese message", (reason, code, message) => {
    expect(mappedError(reason)).toMatchObject({ code, message });
  });
});
