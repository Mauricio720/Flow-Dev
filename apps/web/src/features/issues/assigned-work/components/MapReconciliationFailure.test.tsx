import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAP_SCOPE, givenMap, mapApi, proposalOf, targetOf } from "@/test/mapReconciliation";
import { MapReconciliationSection } from "./MapReconciliationSection";

const show = (onSettled = async () => undefined) => render(<MapReconciliationSection scope={MAP_SCOPE} onSettled={onSettled} />);

beforeEach(() => { vi.mocked(mapApi().get.query).mockReset(); for (const name of ["decide", "adjust", "retry", "conclude"] as const) mapApi()[name].mutate.mockReset().mockResolvedValue({} as never); });

const blank = targetOf({ failure: "Limite de uso", proposal: proposalOf({ outcome: null, explanation: null }) });

describe("map reconciliation failure", () => {
  it("V-12z offers the reason, a retry and Sem mudança with a reason", async () => {
    givenMap({ situation: { state: "failed", pendingTargets: 1, reason: "Limite de uso" }, targets: [blank] });
    show();
    expect(await screen.findByText("Limite de uso")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(mapApi().retry.mutate).toHaveBeenCalledWith(expect.objectContaining(MAP_SCOPE));
    await userEvent.click(await screen.findByRole("button", { name: "Sem mudança" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Motivo" }), "Nada mudou");
    await userEvent.click(screen.getByRole("button", { name: "Registrar" }));
    expect(mapApi().decide.mutate).toHaveBeenCalledWith({ ...MAP_SCOPE, linkId: "l1", version: 1, decision: "unchanged", reason: "Nada mudou" });
  });

  it("V-12z offers no Sem mudança on a target with a proposal", async () => {
    givenMap();
    show();
    await screen.findByRole("button", { name: "Aceitar" });
    expect(screen.queryByRole("button", { name: "Sem mudança" })).toBeNull();
  });
});
