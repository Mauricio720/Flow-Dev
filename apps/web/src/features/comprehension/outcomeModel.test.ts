import { describe, expect, it } from "vitest";
import { webSimulation } from "@/test/comprehensionSimulation";
import { decideOutcomes, initialSelection } from "./outcomeModel";

const titles = (result: ReturnType<typeof decideOutcomes>) => result.outcomes.map((item) => item.outcome.title);

describe("decideOutcomes", () => {
  it("MC V-08h soma os resultados de todas as regras atendidas", () => {
    const result = decideOutcomes(webSimulation(), { alteracao: ["frontend", "trpc"] });
    expect(titles(result)).toEqual(["Leia o AGENTS.md do web", "Leia a skill de tRPC"]);
    expect(result.highlights).toEqual(["rota", "servico"]);
  });

  it("MC V-08g aplica só a primeira regra quando a simulação é de escolha única", () => {
    const block = webSimulation({ match: "first" });
    expect(titles(decideOutcomes(block, { alteracao: ["frontend", "trpc"] }))).toEqual(["Leia o AGENTS.md do web"]);
  });

  it("MC V-08j não inventa resultado sem regra nem padrão, e usa o padrão quando há", () => {
    expect(decideOutcomes(webSimulation(), { alteracao: [] })).toEqual({ outcomes: [], highlights: [] });
    const fallback = { title: "Siga a raiz", detail: "Só a raiz vale.", highlights: ["banco"], unitIds: ["u1"] };
    const result = decideOutcomes(webSimulation({ fallback }), { alteracao: [] });
    expect(titles(result)).toEqual(["Siga a raiz"]);
    expect(result.outcomes[0]!.ruleId).toBeNull();
    expect(result.highlights).toEqual(["banco"]);
  });

  it("MC V-08g começa na primeira opção das condições simples e sem marca nas múltiplas", () => {
    const block = webSimulation({ conditions: [{ id: "a", label: "A", multiple: false, options: [{ id: "x", label: "X" }, { id: "y", label: "Y" }] }, { id: "b", label: "B", multiple: true, options: [{ id: "z", label: "Z" }, { id: "w", label: "W" }] }] });
    expect(initialSelection(block)).toEqual({ a: ["x"], b: [] });
  });
});
