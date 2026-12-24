import type { GuideItemView, SkillHumanCatalog } from "@/features/skill-human/skillHumanContract";

export function guideItem(overrides: Partial<GuideItemView> = {}): GuideItemView {
  return { ref: "aXRlbQ", name: "item", description: "Descrição do item", paths: ["skills/item/SKILL.md"], otherVersions: [], blocked: null, state: "none", requestActive: false, ...overrides };
}

export function readyCatalog(items: { instruction?: GuideItemView[]; rule?: GuideItemView[]; skill?: GuideItemView[] } = {}): SkillHumanCatalog {
  return { kind: "ready", groups: (["instruction", "rule", "skill"] as const).map((type) => ({ type, items: items[type] ?? [] })) };
}
