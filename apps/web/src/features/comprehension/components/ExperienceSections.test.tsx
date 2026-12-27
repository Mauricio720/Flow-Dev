import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { contentV2, plan, question, reportV2, section, sectionsProps, tableModule, textModule, unitV2 } from "@/test/comprehensionV2";
import { ExperienceSections } from "./ExperienceSections";

const show = (content: Parameters<typeof sectionsProps>[0]) => render(<ExperienceSections {...sectionsProps(content)} />);
const sectionNamed = (name: string) => screen.getByRole("region", { name });
const moduleNamed = (name: string) => screen.getByRole("heading", { level: 3, name }).closest("article")!;

describe("ExperienceSections", () => {
  it("MC V-07a mostra as seções na ordem, cada uma com o arranjo e o destaque recebidos", () => {
    show(contentV2([
      section("s1", [textModule("m1", "Visão", { emphasis: "lead" })], { title: "Primeiro", layout: "wide" }),
      section("s2", [textModule("m2", "Lado", { emphasis: "lead" }), textModule("m3", "Outro")], { title: "Segundo", layout: "split" }),
      section("s3", [textModule("m4", "Coluna", { emphasis: "compact" })], { title: "Terceiro", layout: "columns" }),
    ]));
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual(["Primeiro", "Segundo", "Terceiro", "Tudo o que a fonte diz"]);
    expect(["Primeiro", "Segundo", "Terceiro"].map((name) => sectionNamed(name).dataset.layout)).toEqual(["wide", "split", "columns"]);
    expect(within(sectionNamed("Segundo")).getAllByRole("article").map((item) => item.dataset.emphasis)).toEqual(["lead", "standard"]);
  });

  it("MC V-07b não mostra abertura quando a composição não a define", () => {
    show(contentV2([section("s1", [textModule("m1", "Visão")])], { plan: plan() }));
    expect(screen.queryByRole("region", { name: "Abertura" })).toBeNull();
    expect(screen.queryByText("A revisão é um funil.")).toBeNull();
  });

  it("MC V-07b mostra a abertura só na primeira seção", () => {
    const typicalMistake = { text: "Aprovar sem ler o diff.", unitIds: ["u1"] };
    show(contentV2([
      section("s1", [textModule("m1", "Visão")], { title: "Primeiro", opening: true }),
      section("s2", [textModule("m2", "Lado")], { title: "Segundo", opening: true }),
    ], { plan: plan([], { typicalMistake }) }));
    const openings = screen.getAllByRole("region", { name: "Abertura" });
    expect(openings).toHaveLength(1);
    expect(sectionNamed("Primeiro").contains(openings[0]!)).toBe(true);
    expect(openings[0]!.textContent).toContain("A revisão é um funil.");
    expect(openings[0]!.textContent).toContain("Erro comum: Aprovar sem ler o diff.");
  });

  it("MC V-07c mantém o aprofundamento recolhido, com o título visível, e abre por teclado", async () => {
    show(contentV2([section("s1", [textModule("m1", "Detalhes da regra", { depth: "detail" })])]));
    const title = screen.getByRole("heading", { level: 3, name: "Detalhes da regra" });
    const details = title.closest("details")!;
    expect(details.open).toBe(false);
    await userEvent.tab();
    expect(document.activeElement).toBe(title.closest("summary"));
    await userEvent.click(document.activeElement!);
    expect(details.open).toBe(true);
  });

  it("MC V-07d mostra a pergunta nos dois módulos e o aprendizado só onde houver", () => {
    const questions = [question("q1", { text: "O que foi coberto?", representation: "table" }), question("q2", { text: "Qual o caminho?", learns: "Quem chama quem." })];
    show(contentV2([section("s1", [tableModule({ questionId: "q1" }), textModule("m2", "Caminho", { questionId: "q2" })])], { plan: plan(questions) }));
    expect(within(moduleNamed("Cobertura")).getByText("O que foi coberto?")).toBeDefined();
    expect(within(moduleNamed("Cobertura")).queryByText(/O que você aprende/)).toBeNull();
    expect(within(moduleNamed("Caminho")).getByText("Qual o caminho?")).toBeDefined();
    expect(within(moduleNamed("Caminho")).getByText("O que você aprende: Quem chama quem.")).toBeDefined();
  });

  it("MC V-07e mostra só o título e o texto de uma composição de um texto", () => {
    show(contentV2([section("s1", [textModule("m1", "Resumo")])]));
    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(["Resumo"]);
    expect(screen.getByText("Corpo de Resumo.")).toBeDefined();
    expect(screen.queryByRole("heading", { level: 2, name: /Resumo/ })).toBeNull();
    expect(screen.queryByRole("region", { name: "Abertura" })).toBeNull();
    for (const role of ["img", "radio", "checkbox", "combobox", "slider"]) expect(screen.queryByRole(role)).toBeNull();
  });

  it("MC V-07f mostra marcação como texto em título, corpo e célula", () => {
    const hostile = "<script>alert(1)</script> **negrito**";
    const rows = [{ cells: [{ text: hostile, stateUnitId: null }], unitIds: ["u1"] }];
    const { container } = show(contentV2([section("s1", [textModule("m1", hostile, { body: hostile }), tableModule({ columns: ["Valor"], rows })], { title: hostile })]));
    expect(screen.getAllByRole("heading", { level: 2 })[0]!.textContent).toBe(hostile);
    expect(screen.getByRole("cell", { name: hostile })).toBeDefined();
    expect(container.querySelector("script, strong, b")).toBeNull();
  });

  it("MC V-08a filtra a tabela só pelas situações presentes", async () => {
    const units = [unitV2("u1", { state: "passed" }), unitV2("u2", { state: "failed" }), unitV2("u3")];
    const row = (text: string, id: string) => ({ cells: [{ text, stateUnitId: null }, { text: "", stateUnitId: id }], unitIds: [id] });
    show(contentV2([section("s1", [tableModule({ rows: [row("Login", "u1"), row("Saída", "u2"), row("Perfil", "u3")] })])], { units }));
    const filter = screen.getByRole("combobox", { name: "Situação" });
    expect(within(filter).getAllByRole("option").map((option) => option.textContent)).toEqual(["Todas", "passou", "falhou", "não informado"]);
    expect(screen.getByRole("row", { name: /Perfil/ }).textContent).toContain("não informado");
    await userEvent.selectOptions(filter, "falhou");
    expect(screen.getAllByRole("row").slice(1).map((item) => (item as HTMLTableRowElement).cells[0]!.textContent)).toEqual(["Saída"]);
  });

  it("MC V-08a não oferece filtro quando nenhuma linha tem situação", () => {
    show(contentV2([section("s1", [tableModule()])]));
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("row", { name: /Login/ }).textContent).toContain("não informado");
  });

  it("CA-12 CA-16 mantém a página única e os limites abertos quando não há etapas", () => {
    const content = contentV2([section("s1", [textModule("m1", "Visão")], { title: "Primeiro" }), section("s2", [textModule("m2", "Lado")], { title: "Segundo" })]);
    render(<ExperienceSections {...sectionsProps(content, { report: reportV2({ unansweredQuestions: ["O que falta?"] }) })} />);
    expect([sectionNamed("Primeiro"), sectionNamed("Segundo"), sectionNamed("Limites da leitura")]).toHaveLength(3);
    expect(screen.queryByRole("navigation", { name: "Etapas da leitura" })).toBeNull();
    expect(screen.queryByText(/^Ver mais/)).toBeNull();
  });
});
