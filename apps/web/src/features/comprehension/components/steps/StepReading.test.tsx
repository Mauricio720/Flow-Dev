import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Module } from "@flow-dev/api";
import { moduleBase, reportV2, section, sectionsProps, textModule } from "@/test/comprehensionV2";
import { steppedContent } from "@/test/steppedExperience";
import { ExperienceSections } from "../ExperienceSections";

const show = () => render(<ExperienceSections {...sectionsProps(steppedContent(), { report: reportV2({ unansweredQuestions: ["O que falta?"] }) })} />);
const trail = () => screen.getByRole("navigation", { name: "Etapas da leitura" });
const button = (name: string) => screen.getByRole("button", { name });
const step = (name: string) => screen.getByRole("region", { name });
const closedBlock = (name: string) => screen.getByRole("heading", { level: 2, name }).closest("details")!;

describe("StepReading", () => {
  it("CA-02 mostra uma etapa por vez, com trilha, posição, Anterior e Próxima", async () => {
    show();
    expect(within(trail()).getAllByRole("button").map((item) => item.textContent)).toEqual(["1. Objetivo", "2. O que muda", "3. O que depende de você"]);
    expect(within(trail()).getByRole("button", { current: "step" }).textContent).toBe("1. Objetivo");
    expect(screen.getByText("Etapa 1 de 3")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Anterior" })).toBeNull();
    expect(screen.queryByText("A leitura vira uma sequência.")).toBeNull();
    await userEvent.click(button("Próxima"));
    expect(screen.getByText("Etapa 2 de 3")).toBeTruthy();
    expect(screen.queryByText("Entender a spec sem se perder.")).toBeNull();
    await userEvent.click(button("Próxima"));
    expect(screen.queryByRole("button", { name: "Próxima" })).toBeNull();
    await userEvent.click(button("Anterior"));
    expect(step("O que muda")).toBeTruthy();
  });

  it("CA-03 salta pela trilha com o teclado e leva o foco para o início da etapa", async () => {
    show();
    expect(document.activeElement).toBe(document.body);
    button("3. O que depende de você").focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("Etapa 3 de 3")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2, name: "O que depende de você" }));
    button("Anterior").focus();
    await userEvent.keyboard(" ");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2, name: "O que muda" }));
  });

  it("CA-05 mostra a frase própria da etapa vazia", async () => {
    show();
    await userEvent.click(button("3. O que depende de você"));
    expect(within(step("O que depende de você")).getByText("Nenhuma decisão depende de você.")).toBeTruthy();
    expect(within(step("O que depende de você")).queryByText(/^Ver mais/)).toBeNull();
  });

  it("CA-06 mostra o objetivo, as quatro respostas e a evidência de cada uma", async () => {
    show();
    const goal = step("Objetivo");
    expect(within(goal).getByText("Entender a spec sem se perder.")).toBeTruthy();
    expect(within(goal).getAllByRole("term").map((term) => term.textContent)).toEqual(["Problema", "Para quem", "Resultado", "Fica de fora"]);
    expect(within(goal).getAllByRole("definition").at(-1)!.textContent).toBe("O documento não diz.");
    expect(within(goal).getAllByRole("button", { name: /^Evidências de/ })).toHaveLength(4);
    await userEvent.click(within(goal).getByRole("button", { name: "Evidências de Problema" }));
    expect(within(screen.getByRole("dialog")).getByText("Afirmação u2")).toBeTruthy();
  });

  it("CA-08 abre só o conteúdo principal e guarda os demais em Ver mais com a quantidade", async () => {
    show();
    await userEvent.click(button("2. O que muda"));
    const panel = step("O que muda");
    expect(within(panel).getByText("A leitura vira uma sequência.")).toBeTruthy();
    expect(within(panel).getByText("Corpo de Hoje e depois.").closest("details")).toBeNull();
    const more = within(panel).getByText("Ver mais (2)").closest("details")!;
    expect(more.open).toBe(false);
    expect(more.contains(within(panel).getByText("Corpo de Detalhe dois."))).toBe(true);
    await userEvent.click(within(panel).getByText("Ver mais (2)"));
    expect(more.open).toBe(true);
  });

  it("deixa a ilustração e o gráfico à vista, inclusive no Objetivo, e recolhe só o apoio em texto", async () => {
    const picture: Module = { ...moduleBase("i1", "Um farol"), type: "illustration", key: "i1", purpose: "Guiar", scene: "Um farol", analogy: [] };
    const chart: Module = { ...moduleBase("c1", "Prazos"), type: "chart", form: "bars", unit: "dias", total: null, points: [{ label: "Hoje", value: 3, unitIds: ["u1"] }] };
    const sections = [section("goal", [textModule("t1", "Apoio"), picture]), section("change", [textModule("m1", "Hoje e depois"), textModule("m2", "Detalhe"), chart])];
    render(<ExperienceSections {...sectionsProps(steppedContent({ sections }))} />);
    const goal = step("Objetivo");
    expect(within(goal).getByRole("article", { name: "Um farol" }).closest("details")).toBeNull();
    expect(within(goal).getByText("Ver mais (1)")).toBeTruthy();
    await userEvent.click(button("2. O que muda"));
    expect(within(step("O que muda")).getByRole("article", { name: "Prazos" }).closest("details")).toBeNull();
    expect(within(step("O que muda")).getByText("Ver mais (1)")).toBeTruthy();
  });

  it("CA-09 mantém fechados e consultáveis a fonte e os limites em qualquer etapa", async () => {
    show();
    for (const name of ["1. Objetivo", "2. O que muda", "3. O que depende de você"]) {
      await userEvent.click(button(name));
      expect(closedBlock("Tudo o que a fonte diz").open).toBe(false);
      expect(closedBlock("Limites da leitura").open).toBe(false);
    }
    expect(screen.getByText("1 afirmação não aparece na explicação acima")).toBeTruthy();
    expect(["u1", "u2", "u3"].every((id) => screen.getByText(`Afirmação ${id}`))).toBe(true);
  });
});
