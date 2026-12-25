import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { contentV2, reportV2, section, sectionsProps, textModule, unitV2 } from "@/test/comprehensionV2";
import { ExperienceSections } from "../ExperienceSections";

const units = Array.from({ length: 40 }, (_, index) => unitV2(`u${index + 1}`));

describe("fora dos módulos e limites da leitura", () => {
  it("MC V-09d conta as 6 afirmações fora dos módulos e deixa lê-las", async () => {
    const content = contentV2([section("s1", [textModule("m1", "Quase tudo", { unitIds: units.slice(0, 34).map((unit) => unit.id) })])], { units });
    render(<ExperienceSections {...sectionsProps(content)} />);
    await userEvent.click(screen.getByRole("heading", { level: 2, name: "Tudo o que a fonte diz" }));
    expect(screen.getByText("6 afirmações não aparecem na explicação acima")).toBeDefined();
    const items = within(screen.getByRole("list", { name: "Tudo o que a fonte diz" })).getAllByRole("listitem");
    expect(items).toHaveLength(40);
    const outside = items.filter((item) => item.textContent?.includes("Fora da explicação"));
    expect(outside.map((item) => item.querySelector("p")!.textContent)).toEqual(units.slice(34).map((unit) => unit.statement));
  });

  it("MC V-09e reúne descartes, não coberto, papéis e referências, cada um com o motivo", () => {
    const files = [{ path: "SKILL.md", text: "# Skill\n\n## Publicar\n\nSempre revise antes.\n" }];
    const start = files[0]!.text.indexOf("Sempre revise antes.");
    const report = reportV2({
      discardedUnits: 2,
      discardedModules: [{ title: "Achados por severidade", type: "chart", reason: "unproven_number" }],
      uncovered: [{ path: "SKILL.md", heading: "Publicar", start: 9, end: 20 }],
      uncoveredRules: [{ path: "SKILL.md", start, end: start + "Sempre revise antes.".length }],
      missingRoles: ["objective"],
      unread: [{ path: "docs/fora.md", reason: "missing" }],
    });
    render(<ExperienceSections {...sectionsProps(contentV2([section("s1", [textModule("m1", "Resumo")])]), { report, files })} />);
    const limits = within(screen.getByRole("region", { name: "Limites da leitura" }));
    expect(limits.getByText(/^2 afirmações/)).toBeDefined();
    expect(limits.getByRole("list", { name: "Partes que não entraram" }).textContent).toBe("Achados por severidade: Trazia um valor que não está na evidência.");
    expect(limits.getByRole("button", { name: "Publicar" })).toBeDefined();
    expect(limits.getByRole("button", { name: "Sempre revise antes." })).toBeDefined();
    expect(limits.getByRole("list", { name: /não encontrad/i }).textContent).toContain("objetivo");
    expect(limits.getByText("docs/fora.md").closest("li")!.textContent).not.toBe("docs/fora.md");
  });
});
