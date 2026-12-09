import { describe, expect, it } from "vitest";
import { buildTelegramResolution } from "./telegramMessageResolution";

describe("buildTelegramResolution", () => {
  it("renders the answer, in-app resolution and closed states without buttons", () => {
    expect(buildTelegramResolution("answered", "CSV")).toEqual({ text: "✅ Respondida: CSV", buttons: [] });
    expect(buildTelegramResolution("answered_in_app")).toEqual({ text: "✅ Respondida no Flow Dev", buttons: [] });
    expect(buildTelegramResolution("closed")).toEqual({ text: "Encerrada", buttons: [] });
  });
});
