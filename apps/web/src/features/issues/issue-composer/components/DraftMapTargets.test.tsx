import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { serveMap, serveTask, taskApi } from "@/test/taskApi";
import { DRAFT, O, P, R7, T, detailOf, loadOf, revisionOf } from "@/test/tasks";
import { renderWorkspace } from "@/test/workspaceHarness";
import type { IssueDraft, TaskDetail } from "../contract";

const API_TARGET = { kind: "entity" as const, itemId: "api", operation: "change" as const, intent: "Devolver o cupom", baseRevision: 3, name: "API", type: "backend" };
const BANK_TARGET = { ...API_TARGET, itemId: "bank", intent: "Guardar o cupom", name: "Banco", type: "database" };
const SHOP = mapFixture({ entities: [entityFixture("api", { name: "API" }), entityFixture("bank", { name: "Banco", type: "database" })] });

function openDraft(mapTargets: IssueDraft["mapTargets"], patch: Partial<TaskDetail> = {}) {
  const detail = detailOf({ currentRevision: revisionOf({ mapTargets }), ...patch });
  serveTask(detail);
  serveMap(SHOP);
  renderWorkspace(loadOf(detail));
  return within(screen.getByRole("article", { name: "Draft da issue" }));
}

describe("DraftMapTargets", () => {
  it("V-10i saves the operation, intent and removals the author made", async () => {
    const draft = openDraft([API_TARGET, BANK_TARGET]);
    await userEvent.click(draft.getByRole("button", { name: "Editar" }));
    await userEvent.click(within(draft.getByRole("group", { name: "Operação de API" })).getByRole("button", { name: "Investigar" }));
    await userEvent.clear(draft.getByRole("textbox", { name: "Intenção de API" }));
    await userEvent.type(draft.getByRole("textbox", { name: "Intenção de API" }), "Medir a lentidão");
    await userEvent.click(draft.getByRole("button", { name: "Tirar Banco" }));
    taskApi.saveDraft.mutate.mockResolvedValue(undefined as never);
    await userEvent.click(draft.getByRole("button", { name: "Salvar" }));
    expect(taskApi.saveDraft.mutate.mock.calls[0][0]).toMatchObject({ projectId: P, taskId: T, baseRevisionId: R7 });
    expect((taskApi.saveDraft.mutate.mock.calls[0][0].draft as IssueDraft).mapTargets).toEqual([{ ...API_TARGET, operation: "investigate", intent: "Medir a lentidão" }]);
  });

  it("V-10j offers changed targets as one refinement field that applies on its own", async () => {
    const proposal = { operationId: O, baseRevisionId: R7, draft: { ...DRAFT, title: "Outro título", mapTargets: [BANK_TARGET] } };
    openDraft([API_TARGET], { pendingProposal: proposal });
    const review = within(screen.getByRole("region", { name: "Proposta de refinamento" }));
    const field = within(review.getByRole("checkbox", { name: "Aplicar Alvos no mapa" }).closest("li")!);
    expect(field.getByText("Alterar API: Devolver o cupom")).toBeTruthy();
    expect(field.getByText("Alterar Banco: Guardar o cupom")).toBeTruthy();
    await userEvent.click(review.getByRole("checkbox", { name: "Aplicar Título" }));
    taskApi.resolveRefinement.mutate.mockResolvedValue(undefined as never);
    await userEvent.click(review.getByRole("button", { name: "Aplicar selecionados" }));
    expect(taskApi.resolveRefinement.mutate.mock.calls[0][0]).toMatchObject({ decision: "apply", selectedPaths: ["mapTargets"] });
  });
});
