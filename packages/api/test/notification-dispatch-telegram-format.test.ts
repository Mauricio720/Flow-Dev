import { describe, expect, it } from "vitest";
import { notificationDeliveries } from "../src/infra/database/schema";
import { start } from "../../../apps/web/e2e/fakeTelegram/fakeTelegramServer";
import { closeTaskFixture } from "./task-api-support";
import { QUESTIONS, setupTelegram } from "./support/telegramDispatchSetup";

describe("Telegram notification formatting and plain text fallback", () => {
  it("V-03b resends a rejected formatted notice once as plain text and records only its event code", async () => {
    const setup = await setupTelegram({ kind: "text", text: "---\ntitle: Relatório\ntype: review\nverdict: APROVADO\n---\n\n# Resultado\n**Pronto**" });
    const fake = await start();
    try {
      fake.failNext("sendMessage", 400, { ok: false, description: "Bad Request: can't parse entities: Unsupported start tag" });
      await setup.dispatcher(fake.url).tick();
      const requests = fake.calls().filter((call) => call.path.endsWith("/sendMessage"));
      expect(requests).toHaveLength(2);
      expect(requests[0]!.body.parse_mode).toBe("HTML");
      expect(requests[1]!.body.parse_mode).toBeUndefined();
      expect(requests[1]!.body.text).toContain("APROVADO");
      expect(requests[1]!.body.text).not.toMatch(/title:|\*\*/);
      expect((await setup.database.select().from(notificationDeliveries))[0]).toMatchObject({ state: "sent" });
      expect(setup.logs.find((entry) => entry.event === "telegram_format_fallback")).toEqual({ event: "telegram_format_fallback", fields: { code: "EV-02" } });
    } finally { await fake.stop(); await closeTaskFixture(); }
  });

  it("V-03c does not retry other 400 errors or loop after a rejected plain fallback", async () => {
    const setup = await setupTelegram({ kind: "text", text: "# Resultado" });
    const fake = await start();
    try {
      fake.failNext("sendMessage", 400, { ok: false, description: "Bad Request: chat not found" });
      await setup.dispatcher(fake.url).tick();
      expect(fake.calls().filter((call) => call.path.endsWith("/sendMessage"))).toHaveLength(1);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });

  it("V-03c stops after the plain fallback is rejected", async () => {
    const setup = await setupTelegram({ kind: "text", text: "# Resultado" });
    const fake = await start();
    try {
      const rejection = { ok: false, description: "Bad Request: can't parse entities: Unsupported start tag" };
      fake.failNext("sendMessage", 400, rejection);
      fake.failNext("sendMessage", 400, rejection);
      await setup.dispatcher(fake.url).tick();
      expect(fake.calls().filter((call) => call.path.endsWith("/sendMessage"))).toHaveLength(2);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });

  it("resends a question in plain text once when Telegram rejects its HTML", async () => {
    const setup = await setupTelegram({ kind: "question", requestId: crypto.randomUUID(), questions: QUESTIONS });
    const fake = await start();
    try {
      fake.failParseMode("sendMessage");
      await setup.dispatcher(fake.url).tick();
      const requests = fake.calls().filter((call) => call.path.endsWith("/sendMessage"));
      expect(requests.map((call) => call.body.parse_mode)).toEqual(["HTML", undefined, "HTML"]);
      expect(requests[0]!.body.reply_markup).toEqual(requests[1]!.body.reply_markup);
      expect(setup.logs.find((entry) => entry.event === "telegram_format_fallback")).toEqual({ event: "telegram_format_fallback", fields: { code: "EV-02" } });
      expect((await setup.database.select().from(notificationDeliveries))[0]).toMatchObject({ state: "sent" });
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
});
