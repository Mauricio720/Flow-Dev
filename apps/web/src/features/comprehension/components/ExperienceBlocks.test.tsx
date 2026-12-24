import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { contentWith, experienceReport, experienceUnit, flowBlock, tableBlock, textBlock } from "@/test/comprehension";
import type { ExperienceContent, Unit } from "../experienceContract";
import { ExperienceBlocks } from "./ExperienceBlocks";

const renderBlocks = (content: ExperienceContent, onOpenSource = vi.fn()) => render(<ExperienceBlocks content={content} report={experienceReport} illustrations={[]} onOpenSource={onOpenSource} onRedoIllustration={vi.fn()} />);

const itemOf = (statement: string) => within(screen.getByText(statement).closest("li")!);

describe("ExperienceBlocks", () => {
  it("V-10a shows the overview first and keeps the order of the other blocks", () => {
    renderBlocks(contentWith([flowBlock, textBlock, tableBlock]));
    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(["Resumo", "Etapas da revisão", "Vereditos"]);
  });

  it("V-10b labels every nature and offers the source only where there is evidence", () => {
    const bases: [Unit["basis"], string, boolean][] = [["explicit", "Na fonte", true], ["interpretation", "Interpretação", true], ["inference", "Inferência", true], ["hypothetical", "Exemplo hipotético", false], ["undefined", "Não definido", false]];
    const units = bases.map(([basis], index) => experienceUnit(`n${index}`, { basis, force: index === 0 ? "recommendation" : null }));
    const onOpenSource = vi.fn();
    renderBlocks(contentWith([{ ...textBlock, unitIds: units.map((unit) => unit.id) }], units), onOpenSource);
    bases.forEach(([, label, hasSource], index) => {
      const item = itemOf(`Afirmação n${index}`);
      expect(item.getByText(label).textContent).toBe(label);
      expect(item.queryAllByRole("button", { name: "Ver na fonte" })).toHaveLength(hasSource ? 1 : 0);
    });
    expect(itemOf("Afirmação n0").getByText("Recomendação").textContent).toBe("Recomendação");
    itemOf("Afirmação n2").getByRole("button", { name: "Ver na fonte" }).click();
    expect(onOpenSource).toHaveBeenCalledWith("n2", 0);
  });

  it("V-10c shows markup from the AI as text without creating elements", () => {
    const hostile = "<script>alert(1)</script><img src=x onerror=alert(2)>";
    const units = [experienceUnit("x", { statement: hostile })];
    const { container } = renderBlocks(contentWith([{ ...textBlock, unitIds: ["x"], type: "text", body: hostile }], units));
    expect(screen.getAllByText(hostile)).toHaveLength(2);
    expect(container.querySelector("script, img")).toBeNull();
  });
});
