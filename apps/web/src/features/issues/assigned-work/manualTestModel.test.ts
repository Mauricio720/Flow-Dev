import { describe, expect, it } from "vitest";
import { failedOf, generatingOf, manualTestViewOf, MANUAL_TEST_CONTENT, READY_WHEN } from "@/test/manualTest";
import { manualTestBar, manualTestNotice, manualTestShouldPoll } from "./manualTestModel";
import { reportParts, reportSections } from "./manualTestSections";

describe("manual test bar", () => {
  it("V-09c is done with the ready phrase and the generation date", () => {
    expect(manualTestBar(manualTestViewOf())).toEqual({ state: "done", headline: `Instruções prontas · geradas em ${READY_WHEN}` });
    expect(manualTestNotice(manualTestViewOf())).toBeNull();
  });

  it("V-09f fails with the reason and tells when the next generation happens when there is no ready version", () => {
    const view = failedOf("A sessão terminou sem as instruções.", { ready: null });
    expect(manualTestBar(view)).toEqual({ state: "failed", headline: "A geração falhou: A sessão terminou sem as instruções." });
    expect(manualTestNotice(view)).toBe("A geração falhou: A sessão terminou sem as instruções. As instruções serão geradas de novo depois da próxima correção na Revisão ou no QA, ou quando a execução for concluída de novo.");
  });

  it.each(["queued", "generating"] as const)("is current and generating while the latest generation is %s", (state) => {
    const view = generatingOf({ ready: null, latest: { id: "g", state, reason: null, sessionId: null } });
    expect(manualTestBar(view)).toEqual({ state: "current", headline: "Gerando as instruções de teste" });
    expect(manualTestNotice(view)).toBe("As instruções ainda não estão prontas.");
    expect(manualTestShouldPoll(view)).toBe(true);
  });

  it("warns about the new version while a previous one is shown", () => {
    expect(manualTestNotice(generatingOf())).toBe("Gerando uma nova versão das instruções");
  });

  it("warns that the last generation failed and shows the date of the previous version", () => {
    expect(manualTestNotice(failedOf("Sessão interrompida."))).toBe(`A última geração falhou: Sessão interrompida. Mostrando a versão de ${READY_WHEN}.`);
  });

  it("does not poll when ready, failed or without a view", () => {
    expect(manualTestShouldPoll(manualTestViewOf())).toBe(false);
    expect(manualTestShouldPoll(failedOf("x"))).toBe(false);
    expect(manualTestShouldPoll(null)).toBe(false);
  });
});

describe("report sections", () => {
  it("splits the four sections and the production parts, ignoring headings inside code fences", () => {
    const sections = reportSections(`${MANUAL_TEST_CONTENT}\n## Extra\n\`\`\`\n## dentro do bloco\n\`\`\``);
    expect([...sections.keys()]).toEqual(["Preparar", "O que testar", "Como testar", "Produção", "Extra"]);
    expect(sections.get("O que testar")).toBe("Abra a tela de configurações e confira o novo campo.");
    expect(sections.get("Extra")).toContain("## dentro do bloco");
    const parts = reportParts(sections.get("Produção") ?? "");
    expect([...parts.keys()]).toEqual(["Variáveis de ambiente", "Migrations", "Pacotes", "Outros"]);
    expect(parts.get("Migrations")).toBe("0066_manual_test_guides");
  });
});
