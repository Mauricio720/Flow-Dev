import { randomUUID } from "node:crypto";
import type { AgentChoice } from "../../application/agents/agentTypes";
import type { LocalAgentRunner } from "../../application/agents/localAgentRunner";
import { hasApplicationCode, isReadableProjectPath, NO_APPLICATION_CODE_MESSAGE, shapeProjectReading } from "../../application/application-map/projectReadingRules";
import type { MapChatClaim } from "../../application/database/dao/mapChatWorkerDao";
import type { ScopedContextGateway } from "../../application/github/scopedContextGateway";
import type { RepositoryAccessService } from "../../application/services/projects/repositoryAccessService";
import { loadProjectReadingInstructions } from "../agents/agentInstructions";
import { ContextMcpEndpoint } from "../agents/contextMcpEndpoint";
import type { GitHubProjectTreeReader, ProjectTree } from "../github/projectTreeReader";
import { parseProjectReadingOutput, projectReadingJsonSchema } from "./mapOutputSchema";
import { ProjectReadingContext, READING_TOOLS } from "./projectReadingContext";
import { projectReadingFailure } from "./projectReadingFailure";
import { buildProjectReadingPrompt } from "./projectReadingPrompt";

const READING_TIMEOUT_MS = 15 * 60 * 1000;
const READING_MAX_OUTPUT_BYTES = 32 * 1024 * 1024;
const PUBLIC_VISIBILITY = "public";
type Credentials = Awaited<ReturnType<RepositoryAccessService["contextCredentials"]>>;
type Dependencies = { runner: LocalAgentRunner; repositories: Pick<RepositoryAccessService, "contextCredentials">; tree: Pick<GitHubProjectTreeReader, "read">; files: Pick<ScopedContextGateway, "execute"> };
type ReadingRun = { credentials: Credentials; tree: ProjectTree; choice: AgentChoice; signal: AbortSignal };

export class ProjectReadingGateway {
  constructor(private readonly deps: Dependencies) {}

  async run(claim: MapChatClaim, choice: AgentChoice, signal: AbortSignal) {
    try {
      const credentials = await this.deps.repositories.contextCredentials({ userId: claim.userId }, claim.projectId);
      if (!credentials.token && credentials.repository.visibility !== PUBLIC_VISIBILITY) throw new Error("access_lost");
      if (credentials.repository.archived) throw new Error("repository_archived");
      const found = await this.deps.tree.read(credentials);
      const paths = found?.paths.filter(isReadableProjectPath) ?? [];
      if (!found || !found.truncated && !hasApplicationCode(paths)) return withoutCode();
      return await this.readWithAgent({ credentials, tree: { ...found, paths }, choice, signal });
    } catch (error) { throw projectReadingFailure(error); }
  }

  private async readWithAgent({ credentials, tree, choice, signal }: ReadingRun) {
    const { repository, token } = credentials;
    const context = new ProjectReadingContext(this.deps.files, { token, repository, commitSha: tree.commitSha, knownPaths: tree.paths });
    const endpoint = new ContextMcpEndpoint(context, READING_TOOLS);
    const prompt = buildProjectReadingPrompt({ repository: `${repository.owner}/${repository.name}`, tree });
    await endpoint.start();
    try {
      const access = { url: endpoint.urlFor(randomUUID()), capability: context.capability };
      const result = await this.deps.runner.run({ choice, instructions: loadProjectReadingInstructions(), prompt, images: [], outputSchema: projectReadingJsonSchema(), context: access, timeoutMs: READING_TIMEOUT_MS, maxOutputBytes: READING_MAX_OUTPUT_BYTES, signal });
      const output = parseProjectReadingOutput(result.output);
      if (!output) throw new Error("invalid_output");
      const known = new Set([...tree.paths, ...context.readPaths]);
      return { output: shapeProjectReading(output, known), references: [], durationMs: result.durationMs, contextBytes: Buffer.byteLength(prompt) };
    } finally { await endpoint.stop(); }
  }
}

function withoutCode() {
  return { output: { kind: "answer" as const, message: NO_APPLICATION_CODE_MESSAGE, operations: [] }, references: [], durationMs: 0, contextBytes: 0 };
}
