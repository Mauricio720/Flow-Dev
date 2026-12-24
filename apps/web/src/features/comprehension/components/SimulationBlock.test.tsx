import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { experienceUnits, simulationBlock } from "@/test/comprehension";
import { SimulationBlock } from "./SimulationBlock";

const access = { unitsById: new Map(experienceUnits.map((unit) => [unit.id, unit])), onOpenSource: vi.fn() };

describe("SimulationBlock", () => {
  it("V-10f shows the consequence and the deciding statement for a keyboard choice", async () => {
    const user = userEvent.setup();
    const fetcher = vi.spyOn(globalThis, "fetch");
    render(<SimulationBlock block={simulationBlock} access={access} />);
    const result = () => within(screen.getByRole("region", { name: "Consequência" }));
    expect(result().getByText("A revisão segue").tagName).toBe("P");
    await user.tab();
    await user.keyboard("{ArrowDown}");
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Há tasks pendentes" }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Sem pedido de revisão parcial" }).checked).toBe(true);
    expect(result().getByText("A revisão é interrompida").tagName).toBe("P");
    expect(result().getByText("Com tasks pendentes e sem revisão parcial, a revisão é interrompida.").tagName).toBe("P");
    expect(screen.getByText("Nada é executado").textContent).toBe("Nada é executado");
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockRestore();
  });
});
