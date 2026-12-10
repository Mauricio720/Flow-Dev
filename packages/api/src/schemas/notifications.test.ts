import { describe, expect, it } from "vitest";
import { notificationAlertUpdateInputSchema } from "./notifications";

describe("notification alert update input", () => {
  it("accepts partial boolean preferences and requires at least one field", () => {
    expect(notificationAlertUpdateInputSchema.safeParse({ sound: false }).success).toBe(true);
    expect(notificationAlertUpdateInputSchema.safeParse({ highlight: true }).success).toBe(true);
    expect(notificationAlertUpdateInputSchema.safeParse({}).success).toBe(false);
    expect(notificationAlertUpdateInputSchema.safeParse({ sound: "false" }).success).toBe(false);
  });
});
import { notificationEmailInputSchema } from "./notifications";

describe("notificationEmailInputSchema", () => {
  it("accepts an address with 254 characters and rejects 255", () => {
    const valid = `${"a".repeat(242)}@example.com`;
    const invalid = `${"a".repeat(243)}@example.com`;
    expect(notificationEmailInputSchema.safeParse({ email: valid }).success).toBe(true);
    expect(notificationEmailInputSchema.safeParse({ email: invalid }).success).toBe(false);
  });
});
