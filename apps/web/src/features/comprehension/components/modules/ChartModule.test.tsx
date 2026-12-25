import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { contentV2, moduleBase, section, sectionsProps, unitV2 } from "@/test/comprehensionV2";
import { ExperienceSections } from "../ExperienceSections";

const units = [unitV2("u1", { evidence: [{ path: "METRICS.md", excerpt: "1.234 pedidos" }] }), unitV2("u2", { evidence: [{ path: "METRICS.md", excerpt: "12" }] }), unitV2("u3", { evidence: [{ path: "METRICS.md", excerpt: "0" }] })];
const chart = { ...moduleBase("g1", "Pedidos por canal"), type: "chart" as const, form: "bars" as const, unit: "pedidos", total: { value: 1246, unitIds: ["u1", "u2"] }, points: [{ label: "Site", value: 1234, unitIds: ["u1"] }, { label: "Loja", value: 12, unitIds: ["u2"] }, { label: "Telefone", value: 0, unitIds: ["u3"] }] };

describe("gráfico", () => {
  it("MC V-08b traz valor, unidade, total, origem e evidência em texto", async () => {
    const { container } = render(<ExperienceSections {...sectionsProps(contentV2([section("s1", [chart])], { units }))} />);
    const items = within(screen.getByRole("list", { name: "Pedidos por canal" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Site: 1.234 pedidosOrigem: METRICS.md",
      "Loja: 12 pedidosOrigem: METRICS.md",
      "Telefone: 0 pedidosOrigem: METRICS.md",
    ]);
    expect(screen.getByText("Total: 1.246 pedidos")).toBeDefined();
    for (const label of ["Site", "Loja", "Telefone", "Total"]) expect(screen.getByRole("button", { name: `Evidências de ${label}` })).toBeDefined();
    expect([...container.querySelectorAll("ul svg[aria-hidden='true'] rect")].map((bar) => bar.getAttribute("width"))).toEqual(["100%", `${(12 / 1234) * 100}%`, "0%"]);
    await userEvent.click(screen.getByRole("button", { name: "Evidências de Loja" }));
    expect(screen.getByRole("dialog").textContent).toContain("Afirmação u2");
  });
});
