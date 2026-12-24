import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { guideItem, readyCatalog } from "@/test/skillHuman";
import type { SkillHumanCatalog } from "../skillHumanContract";
import { SkillHumanList } from "./SkillHumanList";

const list = (catalog: SkillHumanCatalog) => <SkillHumanList projectId="p1" initial={{ kind: "loaded", catalog }} />;
const rowOf = (name: string) => screen.getByRole("link", { name }).closest("li")!;

describe("SkillHumanList", () => {
  it("V-11o shows every item with name, description, paths and state in words", () => {
    const states = [["none", "Sem experiência"], ["generating", "Em geração"], ["ready", "Pronta"], ["outdated", "A fonte mudou"], ["failed", "Falhou"]] as const;
    render(list(readyCatalog({ skill: states.map(([state]) => guideItem({ ref: state, name: state, state, paths: [`a/${state}.md`, `b/${state}.md`] })) })));
    for (const [state, text] of states) {
      const row = within(rowOf(state));
      expect(row.getByText(text).tagName).toBe("SPAN");
      expect(row.getByText("Descrição do item").tagName).toBe("P");
      expect(row.getByRole("list", { name: "Caminhos" }).textContent).toBe(`a/${state}.mdb/${state}.md`);
      expect(row.getByRole("link", { name: state }).getAttribute("href")).toBe(`/projects/p1/skill-human/${state}`);
    }
    expect(screen.getByRole("heading", { level: 2, name: "Skills (5)" }).textContent).toBe("Skills (5)");
  });

  it("V-11o explains why a file cannot be generated", () => {
    render(list(readyCatalog({ rule: [guideItem({ ref: "a", name: "vazio", blocked: "empty" }), guideItem({ ref: "b", name: "binario", blocked: "not_text" }), guideItem({ ref: "c", name: "grande", blocked: "too_large" })] })));
    expect(within(rowOf("vazio")).getByText("Este arquivo está vazio.").tagName).toBe("P");
    expect(within(rowOf("binario")).getByText("Este arquivo não é texto.").tagName).toBe("P");
    expect(within(rowOf("grande")).getByText("Este arquivo passa de 200 KB.").tagName).toBe("P");
  });

  it.each([["checkout_missing", "Configure a pasta local deste projeto nesta máquina para ver o que orienta os agentes."], ["checkout_invalid", "A pasta local configurada para este projeto não é mais válida nesta máquina."]] as const)("V-11p shows the reason of %s and the link to the settings", (kind, reason) => {
    render(list({ kind }));
    expect(screen.getByText(reason).tagName).toBe("P");
    expect(screen.getByRole("link", { name: "Abrir Configurações" }).getAttribute("href")).toBe("/projects/p1/settings");
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("V-11q says that no rule was found and where the Flow Dev looks", () => {
    render(list(readyCatalog({ skill: [guideItem()] })));
    const rules = within(screen.getByRole("region", { name: "Rules (0)" }));
    expect(rules.getByText("Nenhuma rule encontrada").tagName).toBe("P");
    expect(rules.getByText("O Flow Dev procura em .claude/rules/ e .agents/rules/.").tagName).toBe("P");
  });

  it("V-11r warns about another version and links to it", () => {
    render(list(readyCatalog({ skill: [guideItem({ name: "x", otherVersions: [{ ref: "b3V0cm8", path: ".claude/skills/x/SKILL.md" }] })] })));
    expect(screen.getByRole("link", { name: "Existe outra versão em .claude/skills/x/SKILL.md" }).getAttribute("href")).toBe("/projects/p1/skill-human/b3V0cm8");
  });
});
