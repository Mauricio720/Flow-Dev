import { describe, expect, it } from "vitest";
import { parseManualTestReport } from "./manualTestReport";

const validReport = "# Teste manual — Issue #41\n## Preparar\nSem preparo.\n## O que testar\nCenários.\n## Como testar\n1. Acessar.\n## Produção\n### Variáveis de ambiente\nNada.\n### Migrations\nNada.\n### Pacotes\nNada.\n### Outros\nNada.";

describe("manual test report", () => {
  it("retains valid reports and discards invalid preparation without failing the report", () => {
    const result = parseManualTestReport(`${validReport}\n\n\`\`\`flow-dev-teste-manual\n- ${"x".repeat(301)}\n\`\`\``, 512);
    expect(result).toMatchObject({ ok: true, prepare: null });
    if (result.ok) expect(result.content).toContain("# Teste manual — Issue #41");
  });

  it("reports the exact missing production section reason", () => {
    expect(parseManualTestReport(validReport.replace("## Produção", "## Implantação"), 512))
      .toEqual({ ok: false, reason: "As instruções vieram sem a seção Produção." });
  });

  it("rejects reports over 100 KB and missing report content", () => {
    expect(parseManualTestReport(validReport, 102_401)).toEqual({ ok: false, reason: "As instruções passaram de 100 KB." });
    expect(parseManualTestReport(null, 0)).toEqual({ ok: false, reason: "A sessão terminou sem as instruções." });
  });
});
