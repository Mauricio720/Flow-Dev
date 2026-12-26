import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { comprehensionExample } from "@/test/comprehensionExample";
import { ExampleView } from "./ExampleView";

const identity = () => within(screen.getByRole("region", { name: "Identificação do exemplo" }));

describe("página de um exemplo", () => {
  it("MC V-10k identifica o exemplo de revisão e diz que o tipo ainda não tem entrada", () => {
    render(<ExampleView example={comprehensionExample({ id: "review-work-machines", profile: "review", document: "docs/specs/trabalho-por-maquina/reviews/review-002.md", commit: "b".repeat(40), hasProductEntry: false })} />);
    expect(identity().getByRole("heading").textContent).toBe("Exemplo de desenvolvimento: Revisão");
    for (const value of ["docs/specs/trabalho-por-maquina/reviews/review-002.md", "b".repeat(40), "claude", "sonnet", "low", "25 de dezembro de 2026"]) expect(identity().getByText(value)).toBeDefined();
    expect(identity().getByText("No produto, este tipo aparece na etapa do trabalho")).toBeDefined();
    expect(screen.getByRole("region", { name: "Experiência" }).textContent).toContain("Corpo de Guardas.");
  });

  it("MC V-10k diz que o tipo de uma rule já tem entrada", () => {
    render(<ExampleView example={comprehensionExample()} />);
    expect(identity().getByText("Este tipo já tem entrada no produto")).toBeDefined();
    expect(screen.queryByText("No produto, este tipo aparece na etapa do trabalho")).toBeNull();
  });
});
