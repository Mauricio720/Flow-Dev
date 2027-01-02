import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAP_SCOPE, givenMap, mapApi, proposalOf, targetOf } from "@/test/mapReconciliation";
import { MapReconciliationSection } from "./MapReconciliationSection";

const show = (onSettled = async () => undefined) => render(<MapReconciliationSection scope={MAP_SCOPE} onSettled={onSettled} />);

beforeEach(() => { vi.mocked(mapApi().get.query).mockReset(); for (const name of ["decide", "adjust", "retry", "conclude"] as const) mapApi()[name].mutate.mockReset().mockResolvedValue({} as never); });

const removal = (listHash: string, labels: string[]) => ({ listHash, items: labels.map((label) => ({ kind: "entity" as const, id: label, version: 1, label })) });
const removed = (listHash: string, labels: string[]) => ({ targets: [targetOf({ name: "Cache", proposal: proposalOf({ outcome: "removed", removal: removal(listHash, labels) }) })] });

describe("map removal confirmation", () => {
  it("V-12x lists what leaves and confirms with the list hash", async () => {
    givenMap(removed("h1", ["Cache", "API → Cache"]));
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Aceitar" }));
    const dialog = screen.getByRole("region", { name: "Confirmar remoção" });
    expect(within(dialog).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Cache", "API → Cache"]);
    await userEvent.click(within(dialog).getByRole("button", { name: "Confirmar remoção" }));
    expect(mapApi().decide.mutate).toHaveBeenCalledWith({ ...MAP_SCOPE, linkId: "l1", version: 1, decision: "accepted", listHash: "h1" });
  });

  it("V-12x sends nothing on cancel and returns the focus", async () => {
    givenMap(removed("h1", ["Cache"]));
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Aceitar" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(mapApi().decide.mutate).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Aceitar" })));
  });

  it("V-12x shows the new list when it changed", async () => {
    givenMap(removed("h1", ["Cache"]));
    mapApi().decide.mutate.mockImplementation((async () => {
      givenMap(removed("h2", ["Cache", "Fila"]));
      throw { data: { code: "CONFLICT", reason: "map_decision_conflict" } };
    }) as never);
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Aceitar" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar remoção" }));
    expect(await screen.findByText("Fila")).toBeTruthy();
    expect(screen.getByText("A lista de remoção mudou. Confira os itens antes de confirmar.")).toBeTruthy();
  });
});
