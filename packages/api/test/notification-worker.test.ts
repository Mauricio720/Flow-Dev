import { TEST_TOKEN_SECRET } from "./support/notificationTokenSecret";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { logNotificationConfiguration, runNotificationWorker } from "../src/cli/notificationsWorker";
import { createNotificationDispatcher } from "../src/application/services/notifications/notificationDispatcher";
import { createNotificationRelevance } from "../src/application/services/notifications/notificationRelevance";
import { notificationDeliveries } from "../src/infra/database/schema";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationSettingsDao } from "../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { InMemoryEmailSender } from "./support/inMemoryEmailSender";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

describe("notification worker configuration", () => {
  it("keeps delivery ticks running beside the Telegram update loop", async () => {
    const abort = new AbortController();
    let deliveryTicks = 0;
    let telegramPolls = 0;
    let resolutionRuns = 0;
    let finishTelegramPoll = () => {};
    const wait = async () => { if (deliveryTicks === 2) { abort.abort(); finishTelegramPoll(); } };
    await runNotificationWorker({ worker: { tick: async () => { deliveryTicks += 1; return 0; } } as never, signal: abort.signal, log: () => {}, wait, telegram: { runOnce: async () => { telegramPolls += 1; await new Promise<void>((resolve) => { finishTelegramPoll = resolve; }); } }, resolutionSync: { runOnce: async () => { resolutionRuns += 1; } } });
    expect(deliveryTicks).toBe(2);
    expect(telegramPolls).toBe(1);
    expect(resolutionRuns).toBeGreaterThan(0);
  });
  it("logs disabled configuration and discards queued rows without sending", async () => {
    const entries: Array<Record<string, string>> = [];
    logNotificationConfiguration(false, (entry) => entries.push(entry));
    const setup = await publishedTask();
    try {
      await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-11", occurrenceKey: `worker:${crypto.randomUUID()}`, refs: {}, content: {}, dueAt: new Date(), nextAttemptAt: new Date() });
      const sender = new InMemoryEmailSender();
      const dispatcher = createNotificationDispatcher({ deliveries: new DrizzleNotificationDeliveryDao(setup.database), settings: new DrizzleNotificationSettingsDao(setup.database), claims: new DrizzleIssueClaimDao(setup.database), relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database)), sender, clock: () => new Date(), log: () => {}, configured: false, tokenSecret: TEST_TOKEN_SECRET, baseUrl: "https://flow.example" });
      await dispatcher.tick();
      const [row] = await setup.database.select().from(notificationDeliveries);
      expect(entries).toEqual([{ event: "notifications_disabled" }]);
      expect(row).toMatchObject({ state: "discarded", discardReason: "not_configured" });
      expect(sender.sent).toEqual([]);
    } finally { await closeTaskFixture(); }
  });
  it("starts the production worker and exits cleanly on SIGINT", async () => {
    const setup = await publishedTask();
    const envFile = fileURLToPath(new URL("../../../apps/web/.env.local", import.meta.url));
    const originalEnv = existsSync(envFile) ? readFileSync(envFile) : null;
    try {
      const apiDirectory = fileURLToPath(new URL("..", import.meta.url));
      writeFileSync(envFile, `${originalEnv?.toString() ?? ""}\nDATABASE_URL=${setup.url}\n`);
      const child = spawn("pnpm", ["notifications:worker"], { cwd: apiDirectory, env: { ...process.env, DATABASE_URL: setup.url, RESEND_API_KEY: "", NOTIFICATION_EMAIL_FROM: "" }, stdio: ["ignore", "ignore", "pipe"] });
      let output = "";
      await new Promise<void>((resolve, reject) => {
        child.stderr.on("data", (chunk: Buffer) => { output += chunk.toString(); if (output.includes("notifications_disabled")) { child.kill("SIGINT"); resolve(); } });
        child.once("error", reject);
        child.once("exit", (code, signal) => code === 0 || signal === "SIGINT" ? resolve() : reject(new Error(`worker_exit_${code}:${signal}:${output}`)));
      });
      expect(output).toContain('"event":"notifications_disabled"');
    } finally {
      if (originalEnv) writeFileSync(envFile, originalEnv);
      else if (existsSync(envFile)) unlinkSync(envFile);
      await closeTaskFixture();
    }
  });
});
