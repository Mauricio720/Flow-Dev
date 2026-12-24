import { createAgentRuntime } from "../infra/agentComposition";
import { CodexIllustrationRunner } from "../infra/agents/codexIllustrationRunner";
import { createComprehensionWorkerPool } from "../infra/comprehensionWorkerComposition";
import { createProductionTaskWorkerController } from "../infra/composition";
import { requireDatabase } from "../infra/database/client";

const database = requireDatabase();
const runtime = createAgentRuntime(database);
const controller = createProductionTaskWorkerController(runtime);
const comprehension = createComprehensionWorkerPool({ database, runner: runtime.runner, illustrations: new CodexIllustrationRunner() });
const abort = new AbortController();
abort.signal.addEventListener("abort", () => void runtime.runner.shutdown(), { once: true });
process.once("SIGINT", () => abort.abort());
process.once("SIGTERM", () => abort.abort());
await runtime.endpoint.start();
try {
  await Promise.all([controller.runPool(abort.signal), comprehension.run(abort.signal)]);
} finally {
  await runtime.runner.shutdown();
  await runtime.endpoint.stop();
}
