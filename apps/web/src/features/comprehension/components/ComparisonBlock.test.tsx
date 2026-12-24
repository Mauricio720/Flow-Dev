import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { comparisonBlock, experienceUnits } from "@/test/comprehension";
import { ComparisonBlock } from "./ComparisonBlock";

const access = { unitsById: new Map(experienceUnits.map((unit) => [unit.id, unit])), onOpenSource: vi.fn() };
const scenarioOf = (title: string) => within(screen.getByRole("article", { name: title }));

describe("ComparisonBlock", () => {
  it("V-10j writes each verdict and keeps every note with its line", () => {
    render(<ComparisonBlock block={comparisonBlock} access={access} />);
    expect(scenarioOf("Com retorno antecipado").getByText("Certo").textContent).toBe("Certo");
    expect(scenarioOf("Com aninhamento").getByText("Errado").textContent).toBe("Errado");
    const line = scenarioOf("Com retorno antecipado").getByText("if (!user) return 0;").closest("li")!;
    const note = within(line).getByText("Sai cedo.");
    expect(line.getAttribute("aria-describedby")).toBe(note.id);
    expect(scenarioOf("Com retorno antecipado").getByText("return 20;").closest("li")!.getAttribute("aria-describedby")).toBeNull();
  });

  it("V-10k shows only the texts when there is no code", () => {
    const [right, wrong] = comparisonBlock.scenarios;
    const { container } = render(<ComparisonBlock block={{ ...comparisonBlock, scenarios: [{ ...right, code: null }, { ...wrong, code: { language: "ts", lines: [] } }] }} access={access} />);
    expect(scenarioOf("Com retorno antecipado").getByText("Uma condição por linha.").tagName).toBe("P");
    expect(screen.queryByRole("list", { name: "Código" })).toBeNull();
    expect(container.querySelector("code")).toBeNull();
  });
});
