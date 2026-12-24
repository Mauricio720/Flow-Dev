import { fileURLToPath } from "node:url";
import { CodexIllustrationRunner } from "../../src/infra/agents/codexIllustrationRunner";
import { ProviderRunner } from "../../src/infra/agents/providerRunner";
import { createComprehensionWorkerPool } from "../../src/infra/comprehensionWorkerComposition";
import { requireDatabase } from "../../src/infra/database/client";

const FAKE_CLI = fileURLToPath(new URL("../fixtures/agents/fakeCli.mjs", import.meta.url));
const POLL_MS = 200;

const runner = new ProviderRunner({ claudeBin: FAKE_CLI, codexBin: FAKE_CLI });
const pool = createComprehensionWorkerPool({ database: requireDatabase(), runner, illustrations: new CodexIllustrationRunner({ bin: FAKE_CLI }), pollMs: POLL_MS });
const abort = new AbortController();
process.once("SIGINT", () => abort.abort());
process.once("SIGTERM", () => abort.abort());
try {
  await pool.run(abort.signal);
} finally {
  await runner.shutdown();
  process.exit();
}
