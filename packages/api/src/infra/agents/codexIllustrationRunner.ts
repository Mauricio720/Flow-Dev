import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { AgentRunError, type AgentRun, type AgentRunResult, type LocalAgentRunner } from "../../application/agents/localAgentRunner";
import { isCatalogChoice } from "../../application/agents/agentCatalog";
import { withAgentDirectory } from "./agentDirectory";
import { buildAgentEnvironment } from "./agentEnvironment";
import { withProviderDetail } from "./agentFailure";
import { runAgentProcess } from "./agentProcess";
import { PROVIDER_INFO } from "./agentProviderInfo";
import { createCodexHome, requireCodexAuthFile } from "./codexHome";
import { codexIllustrationArguments } from "./codexIllustrationArguments";
import { interpretCodex, isCodexComplete } from "./codexOutput";
import { latestGeneratedPng } from "./codexIllustrationFiles";
import { withoutSchemaMeta } from "./claudeArguments";

export class CodexIllustrationRunner implements LocalAgentRunner {
  constructor(private readonly options: { bin?: string; env?: NodeJS.ProcessEnv } = {}) {}

  async run(input: AgentRun): Promise<AgentRunResult> {
    if (!isCatalogChoice(input.choice)) throw new AgentRunError("model_unavailable", PROVIDER_INFO.codex.label);
    const authPath = await requireCodexAuthFile(this.options.env ?? process.env);
    const startedAt = Date.now();
    const result = await withAgentDirectory((directory) => this.execute(input, directory, authPath)).catch((error) => { throw withProviderDetail("codex", error); });
    return { output: result.output, durationMs: Date.now() - startedAt, exitCode: result.exitCode };
  }

  private async execute(input: AgentRun, directory: string, authPath: string) {
    const codexHome = await createCodexHome(directory, authPath);
    const workDirectory = join(directory, "work");
    const schemaPath = join(directory, "schema.json");
    await mkdir(workDirectory);
    await writeFile(schemaPath, JSON.stringify(withoutSchemaMeta(input.outputSchema)));
    const args = codexIllustrationArguments({ choice: input.choice, workDirectory, schemaPath });
    const env = buildAgentEnvironment(this.options.env ?? process.env, { CODEX_HOME: codexHome });
    const result = await runAgentProcess({ label: PROVIDER_INFO.codex.label, command: this.options.bin ?? PROVIDER_INFO.codex.command, args, env, cwd: workDirectory, stdin: `${input.instructions}\n\n${input.prompt}`, timeoutMs: input.timeoutMs, signal: input.signal, isComplete: isCodexComplete });
    return { output: { altText: readAltText(result), png: await latestGeneratedPng(codexHome) }, exitCode: result.exitCode };
  }
}

function readAltText(result: Awaited<ReturnType<typeof runAgentProcess>>) {
  const output = interpretCodex(result);
  if (typeof output !== "object" || output === null || typeof (output as { altText?: unknown }).altText !== "string") throw new AgentRunError("invalid_output", "missing_alt_text", result.exitCode);
  return (output as { altText: string }).altText;
}
