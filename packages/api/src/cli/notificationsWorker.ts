import { pathToFileURL } from "node:url";
import { createProductionNotificationDispatcher, notificationEmailConfigured } from "../infra/notificationComposition";
import type { NotificationDispatcher } from "../application/services/notifications/notificationDispatcher";

const POLL_INTERVAL_MS = 5_000;
type Log = (entry: Record<string, string>) => void;

export async function runNotificationWorker(worker: NotificationDispatcher, signal: AbortSignal, log: Log, wait = delay) {
  while (!signal.aborted) {
    await worker.tick().catch((error: unknown) => {
      log({ event: "notifications_worker_tick_failed", errorName: error instanceof Error ? error.name : typeof error });
    });
    if (!signal.aborted) await wait(POLL_INTERVAL_MS, signal);
  }
}

export function logNotificationConfiguration(configured: boolean, log: Log) {
  if (!configured) log({ event: "notifications_disabled" });
}

function delay(duration: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const finish = () => { clearTimeout(timeout); signal.removeEventListener("abort", finish); resolve(); };
    const timeout = setTimeout(finish, duration);
    signal.addEventListener("abort", finish, { once: true });
  });
}

async function main() {
  const configured = notificationEmailConfigured();
  const abort = new AbortController();
  process.once("SIGINT", () => abort.abort());
  process.once("SIGTERM", () => abort.abort());
  logNotificationConfiguration(configured, (entry) => process.stderr.write(`${JSON.stringify(entry)}\n`));
  const log: Log = (entry) => process.stderr.write(`${JSON.stringify(entry)}\n`);
  await runNotificationWorker(createProductionNotificationDispatcher(), abort.signal, log);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
