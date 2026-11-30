import { describe, expect, it } from "vitest";
import { normalizeNotificationEmail } from "./notificationEmailAddress";

describe("normalizeNotificationEmail", () => {
  it("normalizes case and surrounding whitespace", () => expect(normalizeNotificationEmail("  Ana@Empresa.COM ")).toBe("ana@empresa.com"));
  it("rejects addresses without a dotted domain", () => {
    expect(normalizeNotificationEmail("ana@empresa")).toBeNull();
    expect(normalizeNotificationEmail("ana.empresa.com")).toBeNull();
  });
  it("accepts 254 characters and rejects 255", () => {
    const valid = `${"a".repeat(249)}@b.co`;
    const invalid = `${"a".repeat(250)}@b.co`;
    expect(normalizeNotificationEmail(valid)).toHaveLength(254);
    expect(normalizeNotificationEmail(invalid)).toBeNull();
  });
});
