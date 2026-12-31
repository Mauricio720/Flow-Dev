import { fileURLToPath } from "node:url";
import { ProviderRunner } from "../../src/infra/agents/providerRunner";
import { requireDatabase } from "../../src/infra/database/client";
import { createMapChatWorker } from "../../src/infra/mapChatWorkerComposition";

const FAKE_CLI = fileURLToPath(new URL("../fixtures/agents/fakeCli.mjs", import.meta.url));
const POLL_MS = 200;

const runner = new ProviderRunner({ claudeBin: FAKE_CLI, codexBin: FAKE_CLI });
const worker = createMapChatWorker({ database: requireDatabase(), runner, pollMs: POLL_MS });
const abort = new AbortController();
process.once("SIGINT", () => abort.abort());
process.once("SIGTERM", () => abort.abort());
try {
  await worker.run(abort.signal);
} finally {
  await runner.shutdown();
  process.exit();
}
