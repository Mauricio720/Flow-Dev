import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { experienceUnits, flowBlock } from "@/test/comprehension";
import { FlowBlock } from "./FlowBlock";

const renderFlow = (onOpenSource = vi.fn()) => render(<FlowBlock block={flowBlock} access={{ unitsById: new Map(experienceUnits.map((unit) => [unit.id, unit])), onOpenSource }} />);
const texts = (label: string) => within(screen.getByRole("list", { name: label })).getAllByRole("listitem").map((item) => item.textContent);

describe("FlowBlock", () => {
  it("V-10h shows inputs, outputs, branches and evidence of a step chosen by keyboard", async () => {
    const user = userEvent.setup();
    renderFlow();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Conferir o diff" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Ler a spec" }).getAttribute("aria-pressed")).toBe("false");
    expect(texts("Entradas")).toEqual(["diff"]);
    expect(texts("Saídas")).toEqual(["achados"]);
    expect(texts("Desvios")).toEqual(["Se há achados → Emitir o veredito", "Se falta contexto → Ler a spec"]);
    expect(texts("Afirmações")[0]).toContain("A revisão final compara a feature com a spec.");
  });

  it("V-10i opens the source of the statement chosen inside the step", async () => {
    const user = userEvent.setup();
    const onOpenSource = vi.fn();
    renderFlow(onOpenSource);
    await user.click(screen.getByRole("button", { name: "Ler a spec" }));
    await user.click(screen.getByRole("button", { name: "Ver na fonte" }));
    expect(onOpenSource).toHaveBeenCalledExactlyOnceWith("u4", 0);
  });
});
