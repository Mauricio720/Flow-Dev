import { TEST_TOKEN_SECRET } from "./support/notificationTokenSecret";
import { spawn } from "node:child_process";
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

const API_DIRECTORY = fileURLToPath(new URL("..", import.meta.url));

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
    const worker = spawnProductionWorker(setup.url);
    try {
      await worker.logged("notifications_disabled");
      worker.child.kill("SIGINT");
      const { code, signal } = await worker.exited;
      expect(code === 0 || signal === "SIGINT", `worker_exit_${code}:${signal}:${worker.output()}`).toBe(true);
      expect(worker.output()).toContain('"event":"notifications_disabled"');
    } finally {
      worker.child.kill("SIGKILL");
      await worker.exited;
      await closeTaskFixture();
    }
  });
});

function spawnProductionWorker(databaseUrl: string) {
  const env = { ...process.env, DATABASE_URL: databaseUrl, RESEND_API_KEY: "", NOTIFICATION_EMAIL_FROM: "", TELEGRAM_BOT_TOKEN: "" };
  const child = spawn(process.execPath, ["--import", "tsx", "src/cli/notificationsWorker.ts"], { cwd: API_DIRECTORY, env, stdio: ["ignore", "ignore", "pipe"] });
  let output = "";
  const exited = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => child.once("exit", (code, signal) => resolve({ code, signal })));
  const logged = (event: string) => new Promise<void>((resolve, reject) => {
    child.stderr.on("data", (chunk: Buffer) => { output += chunk.toString(); if (output.includes(event)) resolve(); });
    child.once("error", reject);
    child.once("exit", (code, signal) => reject(new Error(`worker_exit_${code}:${signal}:${output}`)));
  });
  return { child, exited, logged, output: () => output };
}
