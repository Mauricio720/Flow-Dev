import type { ComprehensionView, ExperienceView, RequestView } from "@/features/comprehension/comprehensionModel";
import { contentV2, plan, reportV2, section, textModule } from "./comprehensionV2";

export const SOURCE_TEXT = "# Revisão\n\nSempre leia a spec.\nDepois leia o diff.\nSempre leia a spec.\n";

export const summaryModule = textModule("resumo", "Resumo", { body: "A skill revisa a feature inteira." });

export function sourceView(overrides: Partial<ComprehensionView["source"]> = {}): ComprehensionView["source"] {
  return { title: "SKILL.md", profile: { id: "skill", roles: [{ id: "objective", label: "objetivo" }, { id: "limits", label: "limites" }] }, files: [{ path: "SKILL.md", text: SOURCE_TEXT }], unread: [], relations: [], blocked: null, ...overrides };
}

export function requestView(overrides: Partial<RequestView> = {}): RequestView {
  return { id: "request-1", kind: "text", state: "queued", reason: null, createdAt: "2026-12-24T12:00:00.000Z", stalledMachine: null, stage: null, ...overrides };
}

export function experienceView(overrides: Partial<ExperienceView> = {}): ExperienceView {
  return { id: "experience-1", outdated: false, readable: true, content: contentV2([section("s1", [summaryModule])], { plan: plan() }), report: reportV2(), origin: "composed", literalPanes: [], files: [{ path: "SKILL.md", text: SOURCE_TEXT }], generatedAt: "2026-12-24T12:00:00.000Z", illustrations: [], ...overrides };
}

export function comprehensionView(overrides: Partial<ComprehensionView> = {}): ComprehensionView {
  return { source: sourceView(), state: "none", experience: null, oldFormat: false, request: null, ...overrides };
}
