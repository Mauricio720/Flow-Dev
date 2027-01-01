import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { serveMap, serveTask, taskApi } from "@/test/taskApi";
import { P, R7, R8, T, detailOf, loadOf, revisionOf, summaryOf, taskRejection } from "@/test/tasks";
import { renderWorkspace } from "@/test/workspaceHarness";
import type { IssueDraft } from "../contract";

const PROPOSAL = { kind: "new_entity" as const, proposalId: "p1", intent: "Avisar o cliente por e-mail", name: "Notificações", type: "worker" as const, parentId: "api", technology: null, responsibility: null };
const CREATED = { kind: "entity" as const, itemId: "notifications", operation: "create" as const, intent: PROPOSAL.intent, baseRevision: 4, name: "Notificações", type: "worker" };
const SHOP = mapFixture({ entities: [entityFixture("api", { name: "API" })] });

function detailWith(mapTargets: IssueDraft["mapTargets"], version = 7, id = R7) {
  return detailOf({ task: summaryOf({ version }), currentRevision: revisionOf({ mapTargets }, { id }), requiresMapTarget: true });
}

function open() {
  const detail = detailWith([PROPOSAL]);
  serveTask(detail);
  serveMap(SHOP);
  renderWorkspace(loadOf(detail));
  return within(screen.getByRole("article", { name: "Draft da issue" }));
}

const card = () => within(screen.getByRole("region", { name: "Nova parte proposta: Notificações" }));
const accept = () => card().getByRole<HTMLButtonElement>("button", { name: "Aceitar" });

describe("ProposedEntityCard", () => {
  it("V-10o accepts the proposal and reloads the draft with the Criar target", async () => {
    const draft = open();
    expect(await card().findByText("Worker · System Design / API")).toBeTruthy();
    taskApi.acceptMapEntity.mutate.mockResolvedValue(undefined as never);
    taskApi.byId.query.mockResolvedValue(detailWith([CREATED], 8, R8));
    await userEvent.click(accept());
    expect(taskApi.acceptMapEntity.mutate.mock.calls).toEqual([[{ projectId: P, taskId: T, requestKey: expect.any(String), expectedVersion: 7, baseRevisionId: R7, proposalId: "p1" }]]);
    await waitFor(() => expect(screen.queryByRole("region", { name: "Nova parte proposta: Notificações" })).toBeNull());
    expect(draft.getByText("Criar")).toBeTruthy();
    expect(draft.getByText("Avisar o cliente por e-mail")).toBeTruthy();
  });

  it("V-10p blocks accepting while there are unsaved edits and asks to save first", async () => {
    const draft = open();
    await userEvent.click(draft.getByRole("button", { name: "Editar" }));
    await userEvent.type(draft.getByRole("textbox", { name: "Objetivo" }), " sempre");
    expect(accept().disabled).toBe(true);
    expect(card().getByText("Salve o draft antes de aceitar a nova parte.")).toBeTruthy();
    expect(taskApi.acceptMapEntity.mutate).not.toHaveBeenCalled();
  });

  it("V-10q refuses the proposal by saving the draft without it", async () => {
    open();
    taskApi.saveDraft.mutate.mockResolvedValue(undefined as never);
    taskApi.byId.query.mockResolvedValue(detailWith([], 8, R8));
    await userEvent.click(card().getByRole("button", { name: "Recusar" }));
    expect((taskApi.saveDraft.mutate.mock.calls[0][0].draft as IssueDraft).mapTargets).toEqual([]);
    expect(taskApi.saveDraft.mutate.mock.calls[0][0]).toMatchObject({ baseRevisionId: R7, expectedVersion: 7 });
    await waitFor(() => expect(screen.queryByRole("region", { name: "Nova parte proposta: Notificações" })).toBeNull());
    expect(taskApi.acceptMapEntity.mutate).not.toHaveBeenCalled();
  });

  it("V-10r announces why the map refused and keeps the proposal", async () => {
    open();
    const refusal = taskRejection("PRECONDITION_FAILED", "map_entity_refused");
    Object.assign(refusal.data, { fieldErrors: { reason: "O mapa chegou ao limite de 300 entidades." } });
    taskApi.acceptMapEntity.mutate.mockRejectedValue(refusal);
    await userEvent.click(accept());
    expect((await card().findByRole("alert")).textContent).toBe("O mapa não aceitou a nova parte. O mapa chegou ao limite de 300 entidades.");
    expect(accept().disabled).toBe(false);
  });
});
