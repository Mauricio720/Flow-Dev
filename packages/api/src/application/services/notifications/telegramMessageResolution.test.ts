import { describe, expect, it } from "vitest";
import { buildTelegramResolution } from "./telegramMessageResolution";

describe("buildTelegramResolution", () => {
  it("renders the answer, in-app resolution and closed states without buttons", () => {
    expect(buildTelegramResolution("answered", "CSV")).toEqual({ text: { html: "✅ Respondida: CSV", plain: "✅ Respondida: CSV" }, buttons: [] });
    expect(buildTelegramResolution("answered_in_app")).toEqual({ text: { html: "✅ Respondida no Flow Dev", plain: "✅ Respondida no Flow Dev" }, buttons: [] });
    expect(buildTelegramResolution("closed")).toEqual({ text: { html: "Encerrada", plain: "Encerrada" }, buttons: [] });
  });

  it("V-02d escapes angle brackets and ampersands in the answer", () => {
    const result = buildTelegramResolution("answered", "<CSV> & mais");
    expect(result.text.html).toContain("&lt;CSV&gt; &amp; mais");
    expect(result.text.plain).toContain("<CSV> & mais");
  });
});
