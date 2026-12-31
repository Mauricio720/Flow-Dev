import { randomBytes } from "node:crypto";
import { isReadableProjectPath } from "../../application/application-map/projectReadingRules";
import { maskProjectAnswer } from "../../application/application-map/projectTextMask";
import type { RepositoryIdentity } from "../../application/database/dao/projectDao";
import type { IssueContextRequest, ScopedContextGateway } from "../../application/github/scopedContextGateway";
import { TaskError } from "../../application/services/tasks/taskErrors";
import type { ContextCallHandler } from "../agents/contextMcpServer";
import { CONTEXT_TOOLS, type ContextToolName } from "../agents/contextMcpTools";

const CAPABILITY_BYTES = 32;
const MAX_CALLS = 80;
const MAX_RESULT_BYTES = 64 * 1024;
const READING_TOOL_NAMES: ContextToolName[] = ["searchProject", "readProjectFile"];
type ReadingScope = { token: string; repository: RepositoryIdentity; commitSha: string; knownPaths?: string[] };

export const READING_TOOLS = CONTEXT_TOOLS.filter((tool) => READING_TOOL_NAMES.includes(tool.name));

export class ProjectReadingContext implements ContextCallHandler {
  readonly capability = randomBytes(CAPABILITY_BYTES).toString("base64url");
  readonly readPaths = new Set<string>();
  private calls = 0;

  constructor(private readonly gateway: Pick<ScopedContextGateway, "execute">, private readonly scope: ReadingScope) {}

  async handle({ request }: { request: IssueContextRequest }, capability: string) {
    if (capability !== this.capability) throw new TaskError("capability_invalid");
    if (!isAllowed(request)) return unavailable("unsupported_context");
    this.calls += 1;
    if (this.calls > MAX_CALLS) return unavailable("context_limit");
    const result = await this.gateway.execute({ ...this.scope, request });
    if (request.tool === "readProjectFile" && result.status === "done") this.readPaths.add(request.path);
    const answer = { status: result.status, reason: result.reason, data: safeData(result.data) };
    return Buffer.byteLength(JSON.stringify(answer), "utf8") > MAX_RESULT_BYTES ? unavailable("context_limit") : answer;
  }
}

function isAllowed(request: IssueContextRequest) {
  if (request.tool === "searchProject") return true;
  return request.tool === "readProjectFile" && isReadableProjectPath(request.path);
}

function unavailable(reason: string) {
  return { status: "unavailable" as const, reason, data: null };
}

function safeData(value: unknown): unknown {
  if (typeof value === "string") return maskProjectAnswer(value);
  if (Array.isArray(value)) return value.filter(isReadableMatch).map(safeData);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, safeData(item)]));
}

function isReadableMatch(value: unknown) {
  if (!value || typeof value !== "object" || !("path" in value)) return true;
  return typeof value.path === "string" && isReadableProjectPath(value.path);
}
