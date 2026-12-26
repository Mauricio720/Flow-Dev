import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { automationScreens } from "@/test/comprehensionScreens";
import { contentV2, section, sectionsProps } from "@/test/comprehensionV2";
import { ExperienceSections } from "../ExperienceSections";

const show = () => render(<ExperienceSections {...sectionsProps(contentV2([section("s1", [automationScreens()])]))} />);
const preview = (title: string) => screen.getByRole("group", { name: `Prévia da tela ${title}` });

describe("prévia de telas", () => {
  it("desenha a tela com valores de exemplo e avisa que nada é executado", () => {
    show();
    const drawing = preview("Automatizar até a PR");
    for (const text of ["Trabalho atribuído › Execução", "Modelo da revisão", "Opus", "Máximo de rodadas", "3", "Aceitar ressalvas"]) expect(within(drawing).getByText(text)).toBeDefined();
    expect(within(drawing).getByText("(marcado)")).toBeDefined();
    expect(within(drawing).getByText("(atual)").closest("li")!.textContent).toContain("QA");
    expect(drawing.querySelectorAll("input, select, textarea, a")).toHaveLength(0);
    expect(screen.getByText(/Nada é executado/)).toBeDefined();
  });

  it("navega só pelos botões que levam a outra tela e mantém o foco na prévia", async () => {
    show();
    expect(within(preview("Automatizar até a PR")).getAllByRole("button").map((button) => button.textContent)).toEqual(["Confirmar"]);
    await userEvent.click(within(preview("Automatizar até a PR")).getByRole("button", { name: "Confirmar" }));
    const drawing = preview("Em andamento");
    expect(document.activeElement?.contains(drawing)).toBe(true);
    expect(within(drawing).getByRole("cell", { name: "Revisão iniciada" })).toBeDefined();
    expect(within(drawing).getByText("A etapa falhou.")).toBeDefined();
    await userEvent.click(screen.getByRole("button", { name: "1. Automatizar até a PR" }));
    expect(preview("Automatizar até a PR")).toBeDefined();
  });

  it("numera a nota no elemento e abre a evidência dela", async () => {
    show();
    expect(within(preview("Automatizar até a PR")).getByText("(nota 1)").closest("[data-kind]")!.textContent).toContain("Máximo de rodadas");
    const notes = screen.getByRole("list", { name: "O que observar" });
    await userEvent.click(within(notes).getByRole("button", { name: "Evidências de Ao chegar no limite, a automação pausa." }));
    expect(screen.getByRole("dialog")).toBeDefined();
  });
});
