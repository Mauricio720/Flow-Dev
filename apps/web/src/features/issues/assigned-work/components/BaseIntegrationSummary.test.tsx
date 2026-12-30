import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { integrationOf, regressionCycleOf, regressionRoundViewOf } from "@/test/regression";
import { mountRegression, serveRegression } from "@/test/regressionStage";

const RESOLVED = integrationOf({
  result: "resolved",
  files: [{ path: "src/a.ts", decision: "combinado", reason: "a base renomeou a função" }, { path: "src/b.ts", decision: "base", reason: "o trabalho não mudou o valor" }],
  extraFiles: ["src/extra.ts"],
});

async function mountRound(integration: ReturnType<typeof integrationOf>) {
  serveRegression(regressionCycleOf({ state: "approved", rounds: [regressionRoundViewOf(1, { integration, reportVersionId: null })], integration }));
  mountRegression([], true);
  return within(await screen.findByRole("list", { name: "Rodadas" })).getByRole("group", { name: "Integração da base" });
}

describe("integração da base na rodada", () => {
  it("V-11c: mostra a base, cada arquivo com decisão e motivo, e os outros arquivos alterados", async () => {
    const summary = await mountRound(RESOLVED);
    expect(within(summary).getByText("Base main integrada com conflitos resolvidos (a1b2c3d)")).toBeTruthy();
    const [first, second] = within(summary).getAllByRole("listitem");
    expect(first!.textContent).toBe("src/a.tsCombinou os dois: a base renomeou a função");
    expect(second!.textContent).toBe("src/b.tsManteve a base: o trabalho não mudou o valor");
    expect(within(summary).getByText("Outros arquivos que a IA alterou")).toBeTruthy();
    expect(within(summary).getByText("src/extra.ts")).toBeTruthy();
  });

  it("V-11d: diz em texto que a base não foi conferida", async () => {
    const summary = await mountRound(integrationOf({ result: "unavailable", baseSha: null }));
    expect(summary.textContent).toBe("A base main não foi conferida");
  });

  it("V-11d: integração sem conflito mostra a base integrada, sem lista de arquivos", async () => {
    const summary = await mountRound(integrationOf({ result: "integrated" }));
    expect(summary.textContent).toBe("Base main integrada (a1b2c3d)");
    expect(within(summary).queryByRole("list")).toBeNull();
  });

  it("V-11h: diz na rodada que os outros PRs não foram conferidos quando a comparação falhou", async () => {
    const summary = await mountRound(integrationOf({ pullRequests: null }));
    expect(within(summary).getByText("Os outros PRs abertos não foram conferidos.")).toBeTruthy();
  });

  it("não fala dos outros PRs quando nenhum conflita ou quando não houve comparação", async () => {
    const summary = await mountRound(integrationOf({ pullRequests: [] }));
    expect(summary.textContent).toBe("Base main integrada (a1b2c3d)");
  });

  it("mostra a integração atual antes de a rodada existir, sem repeti-la", async () => {
    serveRegression(regressionCycleOf({ state: "executing", stepRole: "integrate", integration: integrationOf({ result: "resolving", files: [{ path: "src/a.ts", decision: null, reason: null }] }), sessions: { regression: null, execute: null } }));
    mountRegression([], true);
    expect(await screen.findByText("src/a.ts")).toBeTruthy();
    expect(screen.getAllByRole("group", { name: "Integração da base" })).toHaveLength(1);
  });

  it("trabalho sem integração registrada não mostra nada novo", async () => {
    serveRegression(regressionCycleOf({ state: "approved", rounds: [regressionRoundViewOf(1, { reportVersionId: null })] }));
    mountRegression([], true);
    expect(await screen.findByRole("list", { name: "Rodadas" })).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Integração da base" })).toBeNull();
  });
});
