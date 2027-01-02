import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAP_SCOPE, givenMap, mapApi, mapViewOf, proposalOf, reconciliationOf, targetOf } from "@/test/mapReconciliation";
import { MapReconciliationSection } from "./MapReconciliationSection";

const show = (onSettled = async () => undefined) => render(<MapReconciliationSection scope={MAP_SCOPE} onSettled={onSettled} />);

beforeEach(() => { vi.mocked(mapApi().get.query).mockReset(); for (const name of ["decide", "adjust", "retry", "conclude"] as const) mapApi()[name].mutate.mockReset().mockResolvedValue({} as never); });

const decided = targetOf({ proposal: proposalOf({ decision: "accepted" }) });

describe("map reconciliation conclusion", () => {
  it("V-10g blocks concluding with the number of targets left", async () => {
    givenMap({ targets: [decided, targetOf({ linkId: "l2", name: "Banco" })] });
    show();
    expect(((await screen.findByRole("button", { name: "Concluir" })) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Falta 1 alvo sem decisão")).toBeTruthy();
  });

  it("V-10g concludes and rereads the publication", async () => {
    givenMap({ targets: [decided] });
    const onSettled = vi.fn(async () => undefined);
    mapApi().conclude.mutate.mockImplementation((async () => mapApi().get.query.mockResolvedValue(mapViewOf({ situation: { state: "settled", pendingTargets: 0 }, reconciliation: reconciliationOf({ state: "concluded", revisionTo: 4 }), targets: [decided] }) as never)) as never);
    show(onSettled);
    const conclude = await screen.findByRole("button", { name: "Concluir" });
    onSettled.mockClear();
    await userEvent.click(conclude);
    expect(mapApi().conclude.mutate).toHaveBeenCalledWith({ ...MAP_SCOPE, version: 1 });
    expect(await screen.findByText("1 mudança no mapa")).toBeTruthy();
    expect(onSettled).toHaveBeenCalled();
  });

  it("V-10h announces that nothing was written and names the targets in preparation", async () => {
    givenMap({ targets: [decided] });
    mapApi().conclude.mutate.mockImplementation((async () => {
      givenMap({ situation: { state: "preparing", pendingTargets: 1 }, targets: [targetOf({ preparing: true })] });
      throw { data: { code: "CONFLICT", reason: "map_proposal_outdated" } };
    }) as never);
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Concluir" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Nada foi gravado: o mapa mudou. Em preparo: API.");
    expect(screen.getByText("Preparando a proposta")).toBeTruthy();
  });
});
