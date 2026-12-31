import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { vi } from "vitest";
import type { AgentRun, LocalAgentRunner } from "../src/application/agents/localAgentRunner";
import type { Operation } from "../src/application/application-map/mapOperations";
import { createMapChatWorker } from "../src/infra/mapChatWorkerComposition";
import { createEntityOp, mapCaseWorld, repositoryAccess, type CaseWorld } from "./application-map-case-support";
import { realCaller } from "./application-map-router-support";
import { githubResponse } from "./fixture";

export const COMMIT = "c".repeat(40);
export const PROJECT_FILES: Record<string, string> = {
  "README.md": "# Loja",
  "src/api/server.ts": 'const password = "segredo-do-banco";\nexport const port = 3000;',
  "src/web/page.tsx": "export default function Page() {}",
  ".env": "TOKEN=nao-pode-sair",
  "config/.secrets/chave.ts": "export const oculto = 1;",
  "certs/server.pem": "conteudo-da-chave",
};
type RunAnswer = (request: AgentRun) => Promise<unknown> | unknown;

export function projectGitHub(files: Record<string, string> = PROJECT_FILES) {
  return vi.fn<typeof fetch>(async (input) => {
    const { pathname } = new URL(String(input));
    if (pathname.includes("/commits/")) return Response.json({ sha: COMMIT });
    if (pathname.includes("/git/trees/")) return Response.json({ truncated: false, tree: Object.keys(files).map((path) => ({ type: "blob", path })) });
    if (pathname === "/search/code") return Response.json({ items: [] });
    const content = files[decodeURIComponent(pathname.split("/contents/")[1] ?? "")];
    if (content === undefined) return githubResponse(String(input));
    return Response.json({ type: "file", encoding: "base64", content: Buffer.from(content).toString("base64") });
  });
}

export function readingRunner(answer: RunAnswer) {
  const requests: AgentRun[] = [];
  const runner: LocalAgentRunner = { run: async (request) => { requests.push(request); return { output: await answer(request), durationMs: 5 }; } };
  return { runner, requests };
}

export async function readingWorld(input: { answer?: RunAnswer; files?: Record<string, string>; runner?: LocalAgentRunner } = {}) {
  const world = await mapCaseWorld();
  const github = projectGitHub(input.files);
  const scripted = readingRunner(input.answer ?? (() => changes([])));
  const workerFor = (hostId: string) => createMapChatWorker({ database: world.state.database, runner: input.runner ?? scripted.runner, hostId, repositories: repositoryAccess(world.state), fetcher: github });
  const caller = realCaller(world, world.ana.userId);
  return { world, github, caller, requests: scripted.requests, worker: workerFor("host-ana"), workerFor };
}

export function startReading(world: CaseWorld, userId = world.ana.userId, requestKey = "leitura") {
  return realCaller(world, userId).startReading({ projectId: world.project.id, requestKey });
}

export const changes = (operations: Operation[], message = "Mapa montado.") => ({ kind: "changes", message, operations });

export function readEntity(ref: string, options: { parent?: string; path?: string } = {}) {
  const operation = createEntityOp(ref, "backend", ref);
  const codeRefs = options.path ? [{ path: options.path, symbol: null }] : [];
  return { ...operation, parent: options.parent ?? null, fields: { ...operation.fields, codeRefs } };
}

export async function consultProject<T>(request: AgentRun, consult: (client: Client) => Promise<T>) {
  const client = new Client({ name: "leitura", version: "1" });
  const headers = { Authorization: `Bearer ${request.context!.capability}` };
  await client.connect(new StreamableHTTPClientTransport(new URL(request.context!.url), { requestInit: { headers } }));
  try { return await consult(client); } finally { await client.close(); }
}

export async function readFile(client: Client, path: string, range = { fromLine: 1, toLine: 20 }) {
  const result = await client.callTool({ name: "readProjectFile", arguments: { path, ...range } });
  return (result.content as { text: string }[])[0]!.text;
}

export async function searchFiles(client: Client, query: string) {
  const result = await client.callTool({ name: "searchProject", arguments: { query } });
  return (result.content as { text: string }[])[0]!.text;
}
