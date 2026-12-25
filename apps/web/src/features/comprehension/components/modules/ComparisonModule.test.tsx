import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { guardComparison } from "@/test/comprehensionModules";
import { contentV2, moduleBase, section, sectionsProps } from "@/test/comprehensionV2";
import { ExperienceSections } from "../ExperienceSections";

const pane = (name: string) => screen.getByRole("region", { name });
const marked = (name: string) => [...pane(name).querySelectorAll("li[data-marked] code")].map((line) => line.textContent);
const show = (literalPanes: string[] = [], module: Parameters<typeof section>[1][number] = guardComparison()) => render(<ExperienceSections {...sectionsProps(contentV2([section("s1", [module])]), { literalPanes })} />);

describe("comparação e código", () => {
  it("MC V-08l destaca as linhas do aspecto nos dois lados, com a consequência, e troca ao mudar", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Sair cedo" }));
    expect(marked("Com retorno antecipado")).toEqual(["if (!user) return 0;"]);
    expect(marked("Com aninhamento")).toEqual(["if (user) {", "}"]);
    expect(screen.getByText("Cada condição fica numa linha.")).toBeDefined();
    await userEvent.click(screen.getByRole("button", { name: "Retorno" }));
    expect(marked("Com retorno antecipado")).toEqual(["return 20;"]);
    expect(marked("Com aninhamento")).toEqual([]);
    expect(screen.queryByText("Cada condição fica numa linha.")).toBeNull();
    expect(within(pane("Com retorno antecipado")).getByText("Certo")).toBeDefined();
    expect(within(pane("Com aninhamento")).getByText("Errado")).toBeDefined();
  });

  it("MC V-08m marca só o painel que não existe na fonte e mostra marcação como texto", () => {
    const { container } = show(["comparacao:0"]);
    expect(within(pane("Com retorno antecipado")).queryByText("Exemplo ilustrativo")).toBeNull();
    expect(within(pane("Com aninhamento")).getByText("Exemplo ilustrativo")).toBeDefined();
    expect(within(pane("Com aninhamento")).getByText("<script>alert(1)</script>", { exact: false })).toBeDefined();
    expect(container.querySelector("script")).toBeNull();
  });

  it("MC V-08m aplica a mesma marca ao código anotado", () => {
    const block = { ...moduleBase("codigo", "Trecho"), type: "code" as const, pane: guardComparison().panes[0]!, aspects: [] };
    show([], block);
    expect(screen.getByText("Exemplo ilustrativo")).toBeDefined();
  });
});
