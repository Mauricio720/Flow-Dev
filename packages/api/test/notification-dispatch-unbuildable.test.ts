import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { notificationDeliveries } from "../src/infra/database/schema";
import { start } from "../../../apps/web/e2e/fakeTelegram/fakeTelegramServer";
import { closeTaskFixture } from "./task-api-support";
import { NOW, setupTelegram } from "./support/telegramDispatchSetup";

const UNBUILDABLE_CONTENT = { projectName: "Projeto", issueNumber: 41, issueTitle: "Exportar", detail: { kind: "text", text: 41 } };

describe("Telegram delivery whose message cannot be built", () => {
  it("fails only that delivery on the first attempt and sends the rest of the batch", async () => {
    const setup = await setupTelegram({ kind: "text", text: "A conta de IA atingiu o limite" });
    const [valid] = await setup.database.select().from(notificationDeliveries);
    await setup.database.insert(notificationDeliveries).values({ ...valid!, id: crypto.randomUUID(), occurrenceKey: `telegram:${crypto.randomUUID()}`, content: UNBUILDABLE_CONTENT, nextAttemptAt: new Date(NOW.getTime() - 1_000) });
    const fake = await start();
    try {
      expect(await setup.dispatcher(fake.url).tick()).toBe(1);
      const [broken] = await setup.database.select().from(notificationDeliveries).where(eq(notificationDeliveries.state, "failed"));
      expect(broken).toMatchObject({ content: UNBUILDABLE_CONTENT, attempts: 1, lastError: "rejected" });
      expect((await setup.database.select().from(notificationDeliveries).where(eq(notificationDeliveries.id, valid!.id)))[0]).toMatchObject({ state: "sent" });
      expect(fake.sentMessages()).toHaveLength(1);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
});
