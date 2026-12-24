import { describe, expect, it } from "vitest";
import { SKILL_HUMAN_PROFILES } from "./skillHumanProfiles";

describe("SKILL_HUMAN_PROFILES", () => {
  it("provides the required elements and interaction guidance for all three profiles", () => {
    expect(SKILL_HUMAN_PROFILES.map((profile) => [profile.id, profile.roles.map((role) => role.id)])).toEqual([
      ["skill", ["objective", "triggers", "limits", "flow", "decisions", "rules", "result"]],
      ["rule", ["scope", "obligations", "prohibitions", "recommendations", "exceptions", "comparison"]],
      ["instruction", ["context", "scope", "skills", "commands", "general"]],
    ]);
    expect(SKILL_HUMAN_PROFILES.every((profile) => profile.guidance.includes("força"))).toBe(true);
    expect(SKILL_HUMAN_PROFILES.every((profile) => profile.guidance.includes("interação"))).toBe(true);
  });
});
