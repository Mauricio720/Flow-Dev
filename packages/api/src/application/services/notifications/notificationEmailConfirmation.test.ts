import { describe, expect, it } from "vitest";
import { buildConfirmationEmail } from "./notificationEmailConfirmation";

describe("buildConfirmationEmail", () => {
  it("provides the confirmation URL as a link in HTML and plain text", () => {
    const result = buildConfirmationEmail({ link: "https://flow.test/notifications/confirm?token=a&b" });
    expect(result.subject).toBe("Confirme seu endereço de e-mail · Flow Dev");
    expect(result.html).toContain("https://flow.test/notifications/confirm?token=a&amp;b");
    expect(result.text).toContain("Confirmar e-mail: https://flow.test/notifications/confirm?token=a&b");
  });
});
