import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAP_SCOPE, givenMap, mapApi, proposalOf, targetOf } from "@/test/mapReconciliation";
import { MapReconciliationSection } from "./MapReconciliationSection";

const show = (onSettled = async () => undefined) => render(<MapReconciliationSection scope={MAP_SCOPE} onSettled={onSettled} />);

beforeEach(() => { vi.mocked(mapApi().get.query).mockReset(); for (const name of ["decide", "adjust", "retry", "conclude"] as const) mapApi()[name].mutate.mockReset().mockResolvedValue({} as never); });

describe("map proposal decision", () => {
  it("V-12v accepts and rejects with a reason by keyboard only", async () => {
    givenMap();
    show();
    (await screen.findByRole("button", { name: "Aceitar" })).focus();
    await userEvent.keyboard("{Enter}");
    expect(mapApi().decide.mutate).toHaveBeenLastCalledWith({ ...MAP_SCOPE, linkId: "l1", version: 1, decision: "accepted" });
    (await screen.findByRole("button", { name: "Recusar" })).focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("Não procede");
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(mapApi().decide.mutate).toHaveBeenLastCalledWith({ ...MAP_SCOPE, linkId: "l1", version: 1, decision: "rejected", reason: "Não procede" });
  });

  it("V-12v writes the decision and keeps it changeable", async () => {
    givenMap({ targets: [targetOf({ proposal: proposalOf({ decision: "accepted" }) })] });
    show();
    expect(await screen.findByText("Aceita")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Recusar" }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByRole("button", { name: "Aceitar" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("V-12w offers no action to who cannot decide", async () => {
    givenMap({ canDecide: false, targets: [targetOf({ proposal: proposalOf({ decision: "accepted" }) })] });
    show();
    expect(await screen.findByText("Aceita")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("V-12w flags an empty reason on the field", async () => {
    givenMap();
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Recusar" }));
    await userEvent.click(screen.getByRole("button", { name: "Registrar" }));
    expect(screen.getByRole("textbox", { name: "Motivo" }).getAttribute("aria-invalid")).toBe("true");
    expect(mapApi().decide.mutate).not.toHaveBeenCalled();
  });

  it("V-12w announces a conflict and reads the current value again", async () => {
    givenMap();
    mapApi().decide.mutate.mockRejectedValue({ data: { code: "CONFLICT", reason: "map_decision_conflict" } });
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Aceitar" }));
    expect((await screen.findByRole("alert")).textContent).toBe("A proposta mudou. Confira o valor atual.");
    expect(mapApi().get.query).toHaveBeenCalledTimes(2);
  });
});
