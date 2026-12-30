import { createProductionSessionWorker } from "../infra/sessionWorkerComposition";
import { isMainModule, shutdownSignal } from "./workerProcess";

export async function runTerminalSessionsWorker(signal: AbortSignal) {
  const worker = createProductionSessionWorker();
  console.info(`[session] service_started host=${worker.hostId} worker=${worker.workerId}`);
  await worker.supervisor.beat();
  await worker.run(signal);
  console.info("[session] service_stopped");
}

if (isMainModule(import.meta.url)) {
  await runTerminalSessionsWorker(shutdownSignal());
  process.exit(0);
}
