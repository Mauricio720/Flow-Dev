import { describe, expect, it } from "vitest";
import { NOTIFICATION_CATALOG } from "./notificationCatalog";

describe("notification catalog", () => {
  it("maps the event waiting for a question response to its exact subject and group", () => {
    expect(NOTIFICATION_CATALOG["EV-02"]).toEqual({ group: "waiting", subject: "o agente fez uma pergunta", action: "Responda à pergunta no trabalho." });
  });
  it("maps every event code exactly once", () => {
    expect(Object.keys(NOTIFICATION_CATALOG)).toEqual(Array.from({ length: 16 }, (_, index) => `EV-${String(index + 1).padStart(2, "0")}`));
  });
});
