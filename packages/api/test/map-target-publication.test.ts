import { describe, expect, it, vi } from "vitest";
import "./map-target-publication-legacy-cases";
import { mapTargetPublicationCase } from "./map-target-publication-support";

describe("map targets required for publication", () => {
  it("rejects preview and direct publish without a linked map target", async () => {
    const scenario = await mapTargetPublicationCase();
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await expect(scenario.caller().preview({ projectId: scenario.project.id, taskId: scenario.taskId, revisionId: scenario.revisionId })).rejects.toMatchObject({ code: "PRECONDITION_FAILED", message: "Adicione pelo menos um alvo no mapa." });
      await expect(scenario.caller().publish({ projectId: scenario.project.id, taskId: scenario.taskId, requestKey: "00000000-0000-4000-8000-000000000071", expectedVersion: 7, revisionId: scenario.revisionId, repositoryId: "202", previewHash: "a".repeat(64) })).rejects.toMatchObject({ message: "Adicione pelo menos um alvo no mapa." });
      expect(scenario.calls.create).toBe(0);
      expect(log).toHaveBeenCalledWith("[map-publication] rejected", { taskId: scenario.taskId, reason: "map_target_required" });
    } finally { log.mockRestore(); await scenario.close(); }
  });

  it("accepts a planned entity target and ignores an undecided proposal", async () => {
    const scenario = await mapTargetPublicationCase({ targets: ({ activeId }) => [{ kind: "entity", itemId: activeId, operation: "create", intent: "Criar fila", baseRevision: 1, name: "Fila", type: "queue" }, { kind: "new_entity", proposalId: "proposal-1", intent: "Criar outra", name: "Outra", type: "queue", parentId: null, technology: null, responsibility: null }] });
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await expect(scenario.caller().preview({ projectId: scenario.project.id, taskId: scenario.taskId, revisionId: scenario.revisionId })).resolves.toMatchObject({ status: "ready" });
      expect(log).not.toHaveBeenCalled();
    } finally { log.mockRestore(); await scenario.close(); }
  });

  it("rejects an undecided proposal without a linked target", async () => {
    const scenario = await mapTargetPublicationCase({ targets: () => [{ kind: "new_entity", proposalId: "proposal-1", intent: "Criar fila", name: "Fila", type: "queue", parentId: null, technology: null, responsibility: null }] });
    try {
      await expect(scenario.caller().preview({ projectId: scenario.project.id, taskId: scenario.taskId, revisionId: scenario.revisionId })).rejects.toMatchObject({ message: "Adicione pelo menos um alvo no mapa." });
    } finally { await scenario.close(); }
  });

  it("reports the removed target name even when another target is valid", async () => {
    const scenario = await mapTargetPublicationCase({ targets: ({ activeId, removedId }) => [{ kind: "entity", itemId: removedId, operation: "change", intent: "Atualizar API", baseRevision: 1, name: "API removida", type: "backend" }, { kind: "entity", itemId: activeId, operation: "change", intent: "Ler API", baseRevision: 1, name: "API", type: "backend" }] });
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await expect(scenario.caller().preview({ projectId: scenario.project.id, taskId: scenario.taskId, revisionId: scenario.revisionId })).rejects.toMatchObject({ message: expect.stringContaining("API removida") });
      expect(log).toHaveBeenCalledWith("[map-publication] rejected", { taskId: scenario.taskId, reason: "map_target_removed" });
      expect(JSON.stringify(log.mock.calls)).not.toContain("API removida");
    } finally { log.mockRestore(); await scenario.close(); }
  });
});
