import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { splitDocuments } from "../../application/agents/agentDocuments";
import { AgentRunError, type AgentRun, type AgentRunResult, type LocalAgentRunner } from "../../application/agents/localAgentRunner";
import { isCatalogChoice } from "../../application/agents/agentCatalog";
import { withAgentDirectory } from "./agentDirectory";
import { buildAgentEnvironment } from "./agentEnvironment";
import { withProviderDetail } from "./agentFailure";
import { runAgentProcess } from "./agentProcess";
import { PROVIDER_INFO } from "./agentProviderInfo";
import { CODEX_TOKEN_VARIABLE, codexArguments } from "./codexArguments";
import { interpretCodex, isCodexComplete } from "./codexOutput";
import { documentPageNotes, writeCodexDocumentPages } from "./codexDocumentPages";
import { writeCodexImageFiles } from "./codexImageFiles";
import { withoutSchemaMeta } from "./claudeArguments";
import { createCodexHome, requireCodexAuthFile } from "./codexHome";

export class CodexRunner implements LocalAgentRunner {
  constructor(private readonly options: { bin?: string; env?: NodeJS.ProcessEnv } = {}) {}

  async run(input: AgentRun): Promise<AgentRunResult> {
    if (!isCatalogChoice(input.choice)) throw new AgentRunError("model_unavailable", PROVIDER_INFO.codex.label);
    const authPath = await requireCodexAuthFile(this.options.env ?? process.env);
    const startedAt = Date.now();
    const result = await withAgentDirectory((directory) => this.execute(input, directory, authPath)).catch((error) => { throw withProviderDetail("codex", error); });
    return { output: interpretCodex(result), durationMs: Date.now() - startedAt, exitCode: result.exitCode };
  }

  private async execute(input: AgentRun, directory: string, authPath: string) {
    const codexHome = await createCodexHome(directory, authPath);
    const workDirectory = join(directory, "work");
    const schemaPath = join(directory, "schema.json");
    await mkdir(workDirectory);
    await writeFile(schemaPath, JSON.stringify(withoutSchemaMeta(input.outputSchema)));
    const { images, documents } = splitDocuments(input.images);
    const imageFiles = await writeCodexImageFiles(directory, images);
    const pages = await writeCodexDocumentPages(directory, documents, input.signal);
    const imagePaths = [...imageFiles, ...pages.flat()];
    const prompt = [input.prompt, ...documentPageNotes(images.length, pages)].join("\n");
    const args = codexArguments({ choice: input.choice, workDirectory, schemaPath, contextUrl: input.context?.url, imagePaths });
    const contextEnvironment: Record<string, string> = input.context ? { [CODEX_TOKEN_VARIABLE]: input.context.capability } : {};
    const env = buildAgentEnvironment(this.options.env ?? process.env, { CODEX_HOME: codexHome, ...contextEnvironment });
    return runAgentProcess({ label: PROVIDER_INFO.codex.label, command: this.options.bin ?? PROVIDER_INFO.codex.command, args, env, cwd: workDirectory, stdin: `${input.instructions}\n\n${prompt}`, timeoutMs: input.timeoutMs, maxOutputBytes: input.maxOutputBytes, signal: input.signal, isComplete: isCodexComplete });
  }
}
