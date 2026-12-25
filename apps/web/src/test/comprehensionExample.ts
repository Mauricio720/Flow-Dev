import type { ComprehensionExample } from "@flow-dev/api";
import { contentV2, reportV2, section, textModule } from "./comprehensionV2";

export function comprehensionExample(overrides: Partial<ComprehensionExample> = {}): ComprehensionExample {
  return {
    id: "rule-code-standards", profile: "rule", document: ".agents/rules/code-standards.md", commit: "a".repeat(40), agent: "claude", model: "sonnet", effort: "low", generatedAt: "2026-12-25T12:00:00.000Z", hasProductEntry: true,
    roles: [{ id: "obligations", label: "obrigações" }], files: [{ path: "SKILL.md", text: "# Regras\n\ntrecho u1\n" }], unread: [], content: contentV2([section("s1", [textModule("m1", "Guardas")])]), report: reportV2(), literalPanes: [], images: {},
    ...overrides,
  };
}
