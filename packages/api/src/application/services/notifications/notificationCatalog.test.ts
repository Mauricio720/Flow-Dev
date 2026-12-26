import { describe, expect, it } from "vitest";
import { isBellOnly, NOTIFICATION_CATALOG } from "./notificationCatalog";

describe("notification catalog", () => {
  it("maps the event waiting for a question response to its exact subject and group", () => {
    expect(NOTIFICATION_CATALOG["EV-02"]).toEqual({ group: "waiting", subject: "o agente fez uma pergunta", action: "Responda à pergunta no trabalho." });
  });
  it("maps every event code exactly once", () => {
    expect(Object.keys(NOTIFICATION_CATALOG)).toEqual(Array.from({ length: 29 }, (_, index) => `EV-${String(index + 1).padStart(2, "0")}`));
  });
  it("maps the new QA, session and manual test events to their specified groups and subjects", () => {
    expect(Object.fromEntries(Object.entries(NOTIFICATION_CATALOG).slice(16).map(([code, event]) => [code, { group: event.group, subject: event.subject }]))).toEqual({
      "EV-17": { group: "completed", subject: "o QA aprovou o trabalho" },
      "EV-18": { group: "waiting", subject: "o QA terminou com ressalvas" },
      "EV-19": { group: "failures", subject: "o QA falhou" },
      "EV-20": { group: "failures", subject: "a conta de IA atingiu o limite de uso" },
      "EV-21": { group: "failures", subject: "a sessão foi interrompida" },
      "EV-22": { group: "completed", subject: "as instruções de teste manual estão prontas" },
      "EV-23": { group: "completed", subject: "a revisão da execução aprovou, você pode publicar" },
      "EV-24": { group: "waiting", subject: "a revisão da execução encontrou bloqueio" },
      "EV-25": { group: "completed", subject: "a Regressão aprovou o trabalho" },
      "EV-26": { group: "waiting", subject: "a Regressão encontrou quebras da feature" },
      "EV-27": { group: "failures", subject: "a Regressão falhou" },
      "EV-28": { group: "failures", subject: "a conta de IA atingiu o limite e o trabalho trocou de conta" },
      "EV-29": { group: "waiting", subject: "a automação pausou" },
    });
  });
  it("V-09d keeps the account switch notice in the bell only", () => {
    expect(NOTIFICATION_CATALOG["EV-28"]).toEqual({ group: "failures", subject: "a conta de IA atingiu o limite e o trabalho trocou de conta", action: "Acompanhe a sessão nova no trabalho.", channels: ["bell"] });
    expect(Object.keys(NOTIFICATION_CATALOG).filter((code) => isBellOnly(code as never))).toEqual(["EV-28"]);
  });
  it("catalogs the automation pause notice in the waiting group", () => {
    expect(NOTIFICATION_CATALOG["EV-29"]).toEqual({ group: "waiting", subject: "a automação pausou", action: "Revise o motivo da pausa no trabalho." });
  });
});
