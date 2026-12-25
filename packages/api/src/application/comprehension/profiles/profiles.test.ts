import { describe, expect, it } from "vitest";
import { DOCUMENT_PROFILES } from "./index";

describe("document comprehension profiles", () => {
  it("MC V-10a defines five document profiles with roles, reading, teaching, questions, and state reporting", () => {
    expect(DOCUMENT_PROFILES.map((profile) => profile.id)).toEqual(["spec", "task", "review", "qa", "generic"]);
    expect(DOCUMENT_PROFILES.every((profile) => profile.roles.length > 0 && profile.reading.length > 0 && profile.teaching.length > 0 && profile.questions.length > 0 && profile.reportsState)).toBe(true);
  });
});
