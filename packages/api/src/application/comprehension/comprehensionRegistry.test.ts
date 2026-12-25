import { describe, expect, it } from "vitest";
import { ComprehensionError } from "./comprehensionErrors";
import { ComprehensionRegistry } from "./comprehensionRegistry";

describe("ComprehensionRegistry", () => {
  it("retorna fonte e perfil pelo identificador e recusa os desconhecidos", () => {
    const source = { type: "sample", resolve: async () => ({ title: "Fonte", profile: "p", files: [], unread: [], relations: [], blocked: null }) };
    const profile = { id: "p", roles: [{ id: "rule", label: "Regra" }], reading: "Procure regras.", teaching: "Explique regras.", questions: [], reportsState: false };
    const registry = new ComprehensionRegistry([source], [profile]);
    expect(registry.source("sample")).toBe(source);
    expect(registry.profile("p")).toBe(profile);
    expect(() => registry.source("missing")).toThrowError(new ComprehensionError("source_unknown"));
    expect(() => registry.profile("missing")).toThrowError(new ComprehensionError("source_unknown"));
  });
});
