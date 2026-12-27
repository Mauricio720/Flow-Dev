import { describe, expect, it } from "vitest";
import { SKILL_HUMAN_PROFILES } from "./skillHumanProfiles";
import { DOCUMENT_PROFILES } from "../../comprehension/profiles";

describe("SKILL_HUMAN_PROFILES", () => {
  it("provides reading, teaching, questions, and no state reporting for three profiles", () => {
    expect(SKILL_HUMAN_PROFILES.map((profile) => [profile.id, profile.roles.map((role) => role.id)])).toEqual([
      ["skill", ["objective", "triggers", "limits", "flow", "decisions", "rules", "result"]],
      ["rule", ["scope", "obligations", "prohibitions", "recommendations", "exceptions", "comparison"]],
      ["instruction", ["context", "scope", "skills", "commands", "general"]],
    ]);
    expect(SKILL_HUMAN_PROFILES.every((profile) => profile.reading.length > 0 && profile.teaching.length > 0 && profile.questions.length > 0 && !profile.reportsState)).toBe(true);
    expect([...DOCUMENT_PROFILES, ...SKILL_HUMAN_PROFILES].map((profile) => profile.id)).toEqual(["spec", "criteria", "task", "review", "qa", "regression", "generic", "skill", "rule", "instruction"]);
  });
});
