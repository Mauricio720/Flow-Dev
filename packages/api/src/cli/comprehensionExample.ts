import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ComprehensionRunError } from "../application/comprehension/comprehensionGateways";
import { toView } from "../application/services/projects/agentSettingsView";
import { ComprehensionExampleService } from "../application/services/comprehension/comprehensionExampleService";
import { ProviderRunner } from "../infra/agents/providerRunner";
import { CodexIllustrationRunner } from "../infra/agents/codexIllustrationRunner";
import { LocalComprehensionTextGateway } from "../infra/comprehension/localComprehensionTextGateway";
import { CodexComprehensionImageGateway } from "../infra/comprehension/codexComprehensionImageGateway";
import { loadExampleSource } from "../infra/comprehension/exampleSource";
import { writeExampleFiles } from "../infra/comprehension/exampleFiles";
import { FsGuideFolderReader } from "../infra/skill-human/fsGuideFolderReader";
import { isCatalogChoice } from "../application/agents/agentCatalog";
import { AGENT_EFFORTS, AGENT_PROVIDERS, type AgentChoice } from "../application/agents/agentTypes";

const API_ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)), "../..");
const REPOSITORY_ROOT = process.env.FLOW_DEV_EXAMPLE_ROOT ? resolve(process.env.FLOW_DEV_EXAMPLE_ROOT) : resolve(API_ROOT, "../..");

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--") args.shift();
  const parsed = parseArgs({ args, options: { id: { type: "string" }, images: { type: "boolean", default: false }, provider: { type: "string" }, model: { type: "string" }, effort: { type: "string" } }, strict: true });
  if (!parsed.values.id) throw new Error("Informe --id <exemplo>.");
  const defaults = toView("skill_human", null);
  const provider = parsed.values.provider ?? defaults.provider;
  const choice = { provider, model: parsed.values.model ?? defaults.model, effort: parsed.values.effort ?? defaults.effort } as AgentChoice;
  if (!AGENT_PROVIDERS.includes(choice.provider) || !AGENT_EFFORTS.includes(choice.effort) || !isCatalogChoice(choice)) throw new Error("Combinação inválida em --provider, --model e --effort.");
  const runner = new ProviderRunner({ claudeBin: process.env.FLOW_DEV_CLAUDE_BIN, codexBin: process.env.FLOW_DEV_CODEX_BIN });
  const service = new ComprehensionExampleService({
    loadSource: (root, id) => loadExampleSource({ root, id, reader: new FsGuideFolderReader() }),
    writeFiles: writeExampleFiles,
    text: new LocalComprehensionTextGateway(runner),
    image: new CodexComprehensionImageGateway(new CodexIllustrationRunner({ bin: process.env.FLOW_DEV_CODEX_BIN })),
  });
  const result = await service.generate({ root: REPOSITORY_ROOT, id: parsed.values.id, choice, images: parsed.values.images });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

main().catch((error: unknown) => {
  const refusals = error instanceof ComprehensionRunError ? error.details?.refusals ?? [] : [];
  const message = error instanceof Error ? error.message : "Falha ao gerar o exemplo.";
  process.stderr.write(`${[message, ...refusals].join("\n")}\n`);
  process.exitCode = 1;
});
