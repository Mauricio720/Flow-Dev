import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAP_SCOPE, givenMap, mapApi, proposalOf, targetOf } from "@/test/mapReconciliation";
import { MapReconciliationSection } from "./MapReconciliationSection";

const show = (onSettled = async () => undefined) => render(<MapReconciliationSection scope={MAP_SCOPE} onSettled={onSettled} />);

beforeEach(() => { vi.mocked(mapApi().get.query).mockReset(); for (const name of ["decide", "adjust", "retry", "conclude"] as const) mapApi()[name].mutate.mockReset().mockResolvedValue({} as never); });

const other = targetOf({ linkId: "l2", name: "Banco" });

describe("map proposal adjustment", () => {
  it("V-12y leaves only the adjusted target preparing and blocks concluding", async () => {
    givenMap({ targets: [targetOf(), other] });
    mapApi().adjust.mutate.mockImplementation((async () => givenMap({ situation: { state: "preparing", pendingTargets: 2 }, targets: [targetOf({ preparing: true }), other] })) as never);
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Pedir ajuste de API" }));
    await userEvent.type(screen.getByRole("textbox"), "Use Rust");
    await userEvent.click(screen.getByRole("button", { name: "Enviar ajuste" }));
    expect(mapApi().adjust.mutate).toHaveBeenCalledWith(expect.objectContaining({ linkId: "l1", version: 1, request: "Use Rust", requestKey: expect.any(String) }));
    expect(await screen.findByText("Preparando a proposta")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Aceitar" })).toHaveLength(1);
    expect((screen.getByRole("button", { name: "Concluir" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("V-12y keeps the previous proposal and shows why the adjustment failed", async () => {
    givenMap({ targets: [targetOf({ failure: "Limite de uso", proposal: proposalOf({ explanation: "Proposta anterior" }) })] });
    show();
    expect(await screen.findByText("A última tentativa falhou: Limite de uso")).toBeTruthy();
    expect(screen.getByText("Proposta anterior")).toBeTruthy();
  });
});
