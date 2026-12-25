import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { reviewJourney } from "@/test/comprehensionModules";
import { contentV2, section, sectionsProps } from "@/test/comprehensionV2";
import { ExperienceSections } from "../ExperienceSections";

const listed = (name: string) => within(screen.getByRole("list", { name })).getAllByRole("listitem").map((item) => item.textContent);

describe("jornada", () => {
  it("MC V-08f mostra entradas, saídas e desvios do passo e destaca o cenário escolhido", async () => {
    render(<ExperienceSections {...sectionsProps(contentV2([section("s1", [reviewJourney()])]))} />);
    expect(within(screen.getByRole("list", { name: "Significados" })).getByText("Comportamento")).toBeDefined();
    await userEvent.click(screen.getByRole("button", { name: "Conferir o diff" }));
    expect(screen.getAllByText("Comportamento").length).toBeGreaterThan(1);
    expect(listed("Entradas")).toEqual(["diff"]);
    expect(listed("Saídas")).toEqual(["achados"]);
    expect(listed("Desvios")).toEqual(["Se há achados → Corrigir", "Se sem achados → Emitir o veredito"]);
    await userEvent.click(screen.getByRole("button", { name: "Sem achados" }));
    expect(screen.getByText(/Cenário: Sem achados/)).toBeDefined();
    expect(screen.getByText(/etapas Ler a spec, Conferir o diff, Emitir o veredito/)).toBeDefined();
    const marked = (value: string) => [...document.querySelectorAll(`button[data-scenario='${value}']`)].map((button) => button.textContent).sort();
    expect(marked("in")).toEqual(["Conferir o diff", "Emitir o veredito", "Ler a spec"]);
    expect(marked("out")).toEqual(["Corrigir"]);
    await userEvent.click(screen.getByRole("button", { name: "Todos os passos" }));
    expect(document.querySelectorAll("button[data-scenario]")).toHaveLength(0);
  });
});
