import { createProductionNotificationDispatcher, createProductionTelegramResolutionSync, createProductionTelegramUpdateLoop, notificationEmailConfigured, telegramNotificationConfigured } from "../infra/notificationComposition";
import type { NotificationDispatcher } from "../application/services/notifications/notificationDispatcher";
import { createInboxMaintenance } from "../infra/notificationInboxComposition";
import { sql } from "../infra/database/client";
import { isMainModule, shutdownSignal } from "./workerProcess";

const POLL_INTERVAL_MS = 5_000;
type Log = (entry: Record<string, string>) => void;
type Runnable = { runOnce(): Promise<void> };
type PollingInput = { signal: AbortSignal; log: Log; wait?: typeof delay };

type WorkerInput = { worker: NotificationDispatcher; signal: AbortSignal; log: Log; wait?: typeof delay; telegram?: Runnable; resolutionSync?: Runnable };

export async function runNotificationWorker({ worker, signal, log, wait = delay, telegram, resolutionSync }: WorkerInput) {
  const telegramTask = telegram ? runTelegramUpdateWorker({ telegram, signal, log, wait }) : Promise.resolve();
  const resolutionTask = resolutionSync ? runResolutionSyncWorker({ sync: resolutionSync, signal, log, wait }) : Promise.resolve();
  while (!signal.aborted) {
    await worker.tick().catch((error: unknown) => {
      log({ event: "notifications_worker_tick_failed", errorName: error instanceof Error ? error.name : typeof error });
    });
    if (!signal.aborted) await wait(POLL_INTERVAL_MS, signal);
  }
  await telegramTask;
  await resolutionTask;
}

export function withInboxMaintenance(dispatcher: NotificationDispatcher, maintenance: { runOnce(now: Date): Promise<void> }, log: Log): NotificationDispatcher {
  return { tick: async () => {
    await maintenance.runOnce(new Date()).catch((error: unknown) => log({ event: "notification_inbox_maintenance_failed", errorName: error instanceof Error ? error.name : typeof error }));
    return dispatcher.tick();
  } };
}

export async function runTelegramUpdateWorker({ telegram, signal, log, wait = delay }: PollingInput & { telegram: Runnable }) {
  while (!signal.aborted) {
    await telegram.runOnce().catch((error: unknown) => log({ event: "telegram_update_loop_failed", errorName: error instanceof Error ? error.name : typeof error }));
    if (!signal.aborted) await wait(POLL_INTERVAL_MS, signal);
  }
}

export async function runResolutionSyncWorker({ sync, signal, log, wait = delay }: PollingInput & { sync: Runnable }) {
  while (!signal.aborted) {
    await sync.runOnce().catch((error: unknown) => log({ event: "telegram_resolution_sync_loop_failed", errorName: error instanceof Error ? error.name : typeof error }));
    if (!signal.aborted) await wait(POLL_INTERVAL_MS, signal);
  }
}

export function logNotificationConfiguration(configured: boolean, log: Log) {
  if (!configured) log({ event: "notifications_disabled" });
}

export function logTelegramConfiguration(configured: boolean, log: Log) {
  if (!configured) log({ event: "telegram_disabled" });
}

function delay(duration: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const finish = () => { clearTimeout(timeout); signal.removeEventListener("abort", finish); resolve(); };
    const timeout = setTimeout(finish, duration);
    signal.addEventListener("abort", finish, { once: true });
  });
}

export async function runNotificationsService(signal: AbortSignal) {
  const configured = notificationEmailConfigured();
  const telegramConfigured = telegramNotificationConfigured();
  logNotificationConfiguration(configured, (entry) => process.stderr.write(`${JSON.stringify(entry)}\n`));
  logTelegramConfiguration(telegramConfigured, (entry) => process.stderr.write(`${JSON.stringify(entry)}\n`));
  const log: Log = (entry) => process.stderr.write(`${JSON.stringify(entry)}\n`);
  const telegram = createProductionTelegramUpdateLoop((event, fields = {}) => log({ event, ...fields }));
  const resolutionSync = createProductionTelegramResolutionSync((event, fields = {}) => log({ event, ...fields }));
  const dispatcher = withInboxMaintenance(createProductionNotificationDispatcher(), createInboxMaintenance(), log);
  await runNotificationWorker({ worker: dispatcher, signal, log, telegram: telegram ?? undefined, resolutionSync: resolutionSync ?? undefined });
}

if (isMainModule(import.meta.url)) {
  await runNotificationsService(shutdownSignal());
  await sql?.end();
}
