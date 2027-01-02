import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAP_SCOPE, givenMap, mapApi, proposalOf, reconciliationOf, targetOf } from "@/test/mapReconciliation";
import { MapReconciliationSection } from "./MapReconciliationSection";

const show = (onSettled = async () => undefined) => render(<MapReconciliationSection scope={MAP_SCOPE} onSettled={onSettled} />);

beforeEach(() => { vi.mocked(mapApi().get.query).mockReset(); for (const name of ["decide", "adjust", "retry", "conclude"] as const) mapApi()[name].mutate.mockReset().mockResolvedValue({} as never); });

describe("map reconciliation section", () => {
  it.each([["preparing", "Preparando"], ["pending", "Aguardando decisão"], ["failed", "Falhou"], ["settled", "Concluída"]] as const)("V-12s writes and announces the state %s", async (state, text) => {
    givenMap({ situation: { state, pendingTargets: 1 } });
    show();
    expect((await screen.findByRole("status")).textContent).toBe(text);
  });

  it("refreshes the stage when the proposal was already ready at the first read", async () => {
    givenMap({ situation: { state: "pending", pendingTargets: 2 } });
    const onSettled = vi.fn(async () => undefined);
    show(onSettled);
    await vi.waitFor(() => expect(onSettled).toHaveBeenCalledTimes(1));
  });

  it("V-12s does not appear when not required", async () => {
    givenMap({ situation: { state: "not_required", pendingTargets: 0 } });
    const { container } = show();
    await vi.waitFor(() => expect(mapApi().get.query).toHaveBeenCalled());
    expect(container.textContent).toBe("");
  });

  it.each([["create", "Criar"], ["change", "Alterar"], ["remove", "Remover"], ["investigate", "Investigar"]])("labels the %s target", async (operation, label) => {
    givenMap({ targets: [targetOf({ operation })] });
    show();
    expect((await screen.findByRole("heading", { name: /API/ })).textContent).toBe(`API ${label}`);
  });

  it("V-12t shows outcome, explanation, before and after of fields and connections, and notes without actions", async () => {
    const created = { kind: "entity" as const, action: "created" as const, id: "e1", name: "Cupons", before: null, after: { name: "Cupons", technology: "Node", codeRefs: [{ path: "src/coupons.ts", symbol: null }] } };
    const connection = { kind: "connection" as const, action: "created" as const, id: "c1", name: "Cupons → Banco", before: null, after: { sourceId: "e1", targetId: "e2", protocol: "SQL" } };
    givenMap({ names: { e1: "Cupons", e2: "Banco" }, notes: ["Arquivo novo fora do alvo"], targets: [targetOf({ name: "Cupons", operation: "create", proposal: proposalOf({ outcome: "created", explanation: "Módulo novo", changes: [created, connection] as never }) })] });
    show();
    const card = (await screen.findByRole("heading", { name: /Cupons/ })).closest("li")!;
    expect(card.textContent).toContain("Criado");
    expect(card.textContent).toContain("Módulo novo");
    expect(card.textContent).toContain("Tecnologia: Não informado →para Node");
    expect(card.textContent).toContain("Referências a código: Não informado →para src/coupons.ts");
    expect(card.textContent).toContain("Destino: Não informado →para Banco");
    const notes = screen.getByRole("heading", { name: "Observações" }).parentElement!;
    expect(notes.textContent).toContain("Arquivo novo fora do alvo");
    expect(within(notes).queryByRole("button")).toBeNull();
  });

  it("V-12u shows the load failure with a retry", async () => {
    mapApi().get.query.mockRejectedValueOnce(new Error("offline"));
    mapApi().get.query.mockResolvedValue((await import("@/test/mapReconciliation")).mapViewOf() as never);
    show();
    await userEvent.click(within(await screen.findByRole("alert")).getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByRole("heading", { name: /API/ })).toBeTruthy();
  });

  it("V-10i shows decisions and reasons read only with the number of changes", async () => {
    givenMap({ situation: { state: "settled", pendingTargets: 0 }, reconciliation: reconciliationOf({ state: "concluded", revisionTo: 5 }), targets: [targetOf({ proposal: proposalOf({ decision: "rejected", decisionReason: "Não procede", decidedByName: "Ana" }) })] });
    show();
    expect(await screen.findByText("2 mudanças no mapa")).toBeTruthy();
    expect(screen.getByText("Não procede")).toBeTruthy();
    expect(screen.getByText(/Recusada · Ana/)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offers no action on a target already written to the map", async () => {
    givenMap({ targets: [targetOf({ proposal: proposalOf({ settled: true, decision: "accepted", decidedByName: "Ana" }) }), targetOf({ linkId: "l2", name: "Banco" })] });
    show();
    const written = (await screen.findByRole("heading", { name: /API/ })).closest("li")!;
    const open = screen.getByRole("heading", { name: /Banco/ }).closest("li")!;
    expect(written.textContent).toContain("Aceita · Ana");
    expect(within(written).queryByRole("button")).toBeNull();
    expect(within(open).queryAllByRole("button").length).toBeGreaterThan(0);
  });
});
