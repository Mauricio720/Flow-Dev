import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { reviewCases } from "@/test/comprehensionModules";
import { contentV2, section, sectionsProps, unitV2 } from "@/test/comprehensionV2";
import { ExperienceSections } from "../ExperienceSections";

const units = [unitV2("u1"), unitV2("a1", { severity: "Alta", state: "failed" }), unitV2("a2", { severity: "Média", state: "failed" }), unitV2("a3", { severity: "Alta", state: "passed" }), unitV2("a4")];
const show = () => render(<ExperienceSections {...sectionsProps(contentV2([section("s1", [reviewCases()])], { units }))} />);
const options = (name: string) => within(screen.getByRole("combobox", { name })).getAllByRole("option").map((option) => option.textContent);
const titles = () => within(screen.getByRole("list", { name: "Casos" })).getAllByRole("button", { expanded: false }).map((button) => button.textContent!.replace(/^(falhou|passou|não informado)(Alta|Média)?/, ""));
const fact = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling!.textContent;

describe("casos", () => {
  it("MC V-08p oferece só os valores presentes e combina os dois filtros, com a contagem", async () => {
    show();
    expect(options("Severidade")).toEqual(["Todas", "Alta", "Média"]);
    expect(options("Situação")).toEqual(["Todas", "falhou", "passou", "não informado"]);
    expect(screen.getByText("4 de 4 casos")).toBeDefined();
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Severidade" }), "Alta");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Situação" }), "falhou");
    expect(titles()).toEqual(["Login sem limite"]);
    expect(screen.getByText("1 de 4 casos")).toBeDefined();
  });

  it("MC V-08q mostra esperado, observado e impacto do caso aberto", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: /Login sem limite/ }));
    expect([fact("Esperado"), fact("Observado"), fact("Impacto")]).toEqual(["Esperado de Login sem limite", "Observado de Login sem limite", "Impacto de Login sem limite"]);
  });

  it("MC V-08q diz não informado para campo ausente e situação desconhecida", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: /Sem registro/ }));
    expect([fact("Esperado"), fact("Observado"), fact("Impacto"), fact("Severidade"), fact("Situação")]).toEqual(Array(5).fill("não informado"));
  });
});
