import { runIssueDeletionWorker } from "./issueDeletionWorker";
import { runNotificationsService } from "./notificationsWorker";
import { runTasksWorker } from "./tasksWorker";
import { runTerminalSessionsWorker } from "./terminalSessionsWorker";
import { isMainModule, shutdownSignal } from "./workerProcess";

type Worker = (signal: AbortSignal) => Promise<void>;

const WORKERS: Record<string, Worker> = {
  tasks: runTasksWorker,
  issue_deletion: runIssueDeletionWorker,
  sessions: runTerminalSessionsWorker,
  notifications: runNotificationsService,
};

export async function runWorkers(workers: Record<string, Worker>, signal: AbortSignal) {
  const results = await Promise.all(Object.entries(workers).map(([name, run]) => settled(name, run, signal)));
  return results.every(Boolean);
}

async function settled(name: string, run: Worker, signal: AbortSignal) {
  try {
    await run(signal);
    return true;
  } catch (error) {
    console.error(`[workers] ${name} stopped`, error);
    return false;
  }
}

if (isMainModule(import.meta.url)) process.exit((await runWorkers(WORKERS, shutdownSignal())) ? 0 : 1);
