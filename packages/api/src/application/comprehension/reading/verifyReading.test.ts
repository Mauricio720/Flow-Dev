import { describe, expect, it } from "vitest";
import type { UnitV2 } from "../contract/unit";
import { verifyReading } from "./verifyReading";

const file = { path: "spec.md", text: "# Regras\nDeve rodar o teste.\nNunca publique sem revisão.\n" };
const unit = (id: string, excerpt: string, patch: Partial<UnitV2> = {}): UnitV2 => ({ id, role: "requirement", statement: excerpt, kind: "requirement", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: file.path, excerpt }], severity: null, state: null, ...patch });
const check = (units: UnitV2[], patch: Partial<Parameters<typeof verifyReading>[0]> = {}) => verifyReading({ units, files: [file], unread: [], roles: ["requirement", "criterion"], reportsState: true, ...patch });

describe("verifyReading", () => {
  it("MC V-02d normalizes severity and state, and fills missing profile roles", () => {
    const result = check([unit("a", "Severidade Alta. Aprovação passou.", { severity: "Alta", state: "passed" })], { files: [{ path: file.path, text: `${file.text}Severidade Alta. Aprovação passou.\n` }] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result).toMatchObject({ units: [{ severity: "Alta", state: "passed" }], report: { missingRoles: ["criterion"] } });
  });

  it("MC V-02g lists uncovered rules with source locations, then omits rules supported by evidence", () => {
    const result = check([unit("a", "Deve rodar o teste.")]);
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report.uncoveredRules).toEqual([{ path: file.path, start: 29, end: 57 }]);
  });

  it("MC V-02h keeps undefined points without counting them as discarded and marks doubtful force", () => {
    const result = check([unit("a", "Deve rodar o teste.", { basis: "undefined", evidence: [], force: "obligation" }), unit("b", "Recomenda revisar.", { force: "obligation", evidence: [{ path: "guide.md", excerpt: "Recomenda revisar." }] })], { files: [{ path: "guide.md", text: "Recomenda revisar." }] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report).toMatchObject({ requiredUnits: 1, discardedUnits: 0, doubtfulForce: ["b"] });
  });

  it("MC V-02i accepts exactly twenty percent discarded and rejects more than twenty percent", () => {
    const valid = Array.from({ length: 4 }, (_, index) => unit(`ok${index}`, "Deve rodar o teste."));
    expect(check([...valid, unit("bad", "Trecho que não existe.")]).kind).toBe("accepted");
    expect(check([...valid, unit("bad1", "Trecho que não existe."), unit("bad2", "Outro trecho inexistente.")]).kind).toBe("low_fidelity");
  });

  it("MC V-02j lists the sections and roles left without a claim, ignoring headings inside code", () => {
    const guide = { path: "guide.md", text: "# Start\nDeve rodar o teste.\n\n```md\n# command\n```\n\n## Uncovered\nNo evidence here.\n" };
    const evidence = [{ path: guide.path, excerpt: "Deve rodar o teste." }];
    const result = check([unit("a", "Deve rodar o teste.", { evidence })], { files: [guide], unread: [{ path: "extra.md", reason: "missing" }] });
    expect(result.kind).toBe("accepted");
    if (result.kind !== "accepted") return;
    expect(result.report.uncovered.map((section) => section.heading)).toEqual(["Uncovered"]);
    expect(result.report).toMatchObject({ missingRoles: ["criterion"], unread: [{ path: "extra.md", reason: "missing" }] });
  });

  it("MC V-02j returns empty for a reading with no claims", () => {
    expect(check([])).toEqual({ kind: "empty" });
  });

  it("MC V-02h evaluates force words across all evidence excerpts together", () => {
    const result = check([unit("a", "Deve seguir a regra.", { evidence: [{ path: file.path, excerpt: "Deve seguir." }, { path: file.path, excerpt: "Prefira outra forma." }] })], { files: [{ path: file.path, text: "Deve seguir. Prefira outra forma." }] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report.doubtfulForce).toEqual([]);
  });
});
