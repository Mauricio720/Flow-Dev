import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { contentV2, reportV2, section, sectionsProps, textModule, unitV2 } from "@/test/comprehensionV2";
import { ExperienceSections } from "../ExperienceSections";

const icon = (title: string) => screen.getByRole("button", { name: `Evidências de ${title}` });

describe("painel de evidências", () => {
  it("MC V-09a lista as 3 afirmações do elemento com natureza, força, condições e exceções", async () => {
    const units = [
      unitV2("u1", { force: "obligation", conditions: ["há diff"], exceptions: ["rascunho"] }),
      unitV2("u2", { force: "recommendation", basis: "interpretation" }),
      unitV2("u3", { basis: "inference" }),
    ];
    const content = contentV2([section("s1", [textModule("m1", "Revisão", { unitIds: ["u1", "u2", "u3"] })])], { units });
    render(<ExperienceSections {...sectionsProps(content, { report: reportV2({ doubtfulForce: ["u2"] }) })} />);
    await userEvent.click(icon("Revisão"));
    const items = within(screen.getByRole("dialog", { name: "Evidências de Revisão" })).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]!.textContent).toContain("Na fonte");
    expect(items[0]!.textContent).toContain("Obrigação");
    expect(items[0]!.textContent).toContain("Quando: há diff");
    expect(items[0]!.textContent).toContain("Exceto: rascunho");
    expect(items[1]!.textContent).toContain("Interpretação");
    expect(items[1]!.textContent).toContain("Confira a força na fonte");
    expect(items[0]!.textContent).not.toContain("Confira a força na fonte");
    expect(items[2]!.textContent).toContain("Inferência");
  });

  it("MC V-09b abre o arquivo que gerou a afirmação e devolve o foco ao ícone", async () => {
    const phrase = "Leia a spec antes do diff.";
    const files = [{ path: "AGENTS.md", text: `# Raiz\n\n${phrase}\n` }, { path: "apps/web/AGENTS.md", text: `# Web\n\nPrimeiro.\n${phrase}\n` }];
    const start = files[1]!.text.indexOf(phrase);
    const locations = { u1: [{ path: "apps/web/AGENTS.md", start, end: start + phrase.length }] };
    const content = contentV2([section("s1", [textModule("m1", "Ordem")])]);
    render(<ExperienceSections {...sectionsProps(content, { files, report: reportV2({ locations }) })} />);
    await userEvent.click(icon("Ordem"));
    await userEvent.click(screen.getByRole("button", { name: "Ver na fonte" }));
    const dialog = screen.getByRole("dialog", { name: "Fonte: apps/web/AGENTS.md" });
    expect(dialog.querySelector("mark")!.textContent).toBe(phrase);
    expect(dialog.textContent).toContain("# Web");
    expect(dialog.textContent).not.toContain("# Raiz");
    await userEvent.click(within(dialog).getByRole("button", { name: "Voltar" }));
    expect(screen.getByRole("dialog", { name: "Evidências de Ordem" })).toBeDefined();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(icon("Ordem"));
  });

  it("MC V-09c marca o que se apoia em interpretação, inferência e hipótese sem abrir o painel", () => {
    const units = [unitV2("u1"), unitV2("u2", { basis: "interpretation" }), unitV2("u3", { basis: "inference" }), unitV2("u4", { basis: "hypothetical" })];
    const modules = [textModule("m1", "Fonte"), textModule("m2", "Lida", { unitIds: ["u2"] }), textModule("m3", "Deduzida", { unitIds: ["u3"] })];
    const content = contentV2([section("s1", modules), section("s2", [textModule("m4", "Suposta", { unitIds: ["u4"] })])], { units });
    render(<ExperienceSections {...sectionsProps(content)} />);
    const moduleOf = (name: string) => screen.getByRole("heading", { level: 3, name }).closest("article")!;
    expect(within(moduleOf("Lida")).getByText("Interpretação")).toBeDefined();
    expect(within(moduleOf("Deduzida")).getByText("Inferência")).toBeDefined();
    expect(within(moduleOf("Suposta")).getByText("Exemplo hipotético")).toBeDefined();
    expect(within(moduleOf("Fonte")).queryByText(/Na fonte|Interpretação|Inferência|hipotético/)).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
