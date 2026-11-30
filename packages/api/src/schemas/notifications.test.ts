import { describe, expect, it } from "vitest";
import { notificationEmailInputSchema } from "./notifications";

describe("notificationEmailInputSchema", () => {
  it("accepts an address with 254 characters and rejects 255", () => {
    const valid = `${"a".repeat(242)}@example.com`;
    const invalid = `${"a".repeat(243)}@example.com`;
    expect(notificationEmailInputSchema.safeParse({ email: valid }).success).toBe(true);
    expect(notificationEmailInputSchema.safeParse({ email: invalid }).success).toBe(false);
  });
});
