import { createProductionIssueDeletionWorker } from "../infra/issueDeletionComposition";
import { isMainModule, shutdownSignal } from "./workerProcess";

const POLL_INTERVAL_MS = 1000;

export async function runIssueDeletionWorker(signal: AbortSignal) {
  const worker = createProductionIssueDeletionWorker();
  while (!signal.aborted) {
    const handled = await worker.tick().catch((error: unknown) => {
      process.stderr.write(`${JSON.stringify({ event: "issueDeletion.worker.tick_failed", errorName: error instanceof Error ? error.name : typeof error })}\n`);
      return false;
    });
    if (!handled) await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

if (isMainModule(import.meta.url)) await runIssueDeletionWorker(shutdownSignal());
