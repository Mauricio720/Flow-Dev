import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { signInStoryboard } from "@/test/comprehensionModules";
import { contentV2, section, sectionsProps, unitV2 } from "@/test/comprehensionV2";
import { ExperienceSections } from "../ExperienceSections";

const content = contentV2([section("s1", [signInStoryboard()])], { units: [unitV2("u1", { statement: "O e-mail é obrigatório." })] });
const show = () => render(<ExperienceSections {...sectionsProps(content)} />);
const fact = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling!.textContent;

describe("storyboard", () => {
  it("MC V-08n avança pelos quadros mostrando ator, ação, observável e critérios", async () => {
    show();
    expect(screen.getByText("Protótipo ilustrativo")).toBeDefined();
    expect([fact("Ator"), fact("Ação"), fact("O que se observa")]).toEqual(["Pessoa", "Preenche o e-mail", "O botão habilita"]);
    await userEvent.click(screen.getByRole("button", { name: "Avançar" }));
    expect([fact("Ator"), fact("Ação"), fact("O que se observa")]).toEqual(["Sistema", "Valida o e-mail", "Aparece o aviso"]);
    expect(within(screen.getByRole("list", { name: "Critérios deste quadro" })).getByText("O e-mail é obrigatório.")).toBeDefined();
    expect(screen.getByRole("button", { name: "2. Envio" }).getAttribute("aria-current")).toBe("step");
    expect(screen.getByText("Protótipo ilustrativo")).toBeDefined();
  });

  it("MC V-08o desenha os elementos como texto, sem nada que a pessoa acione", () => {
    show();
    const drawing = screen.getByRole("group", { name: "Protótipo da tela" });
    expect([...drawing.querySelectorAll("[data-kind]")].map((element) => element.getAttribute("data-kind"))).toEqual(["heading", "field", "button"]);
    expect(drawing.textContent).toContain("Campo de Formulário");
    expect(drawing.querySelectorAll("input, button, select, textarea, a, [tabindex]")).toHaveLength(0);
  });
});
