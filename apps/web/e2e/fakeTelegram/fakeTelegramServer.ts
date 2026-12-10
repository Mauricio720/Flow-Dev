import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

type RequestRecord = { method: string; path: string; body: Record<string, unknown> };
type Failure = { status: number; body?: unknown; successfulCallsBeforeFailure: number };
const HOST = "127.0.0.1";
const CONTROL_UPDATES_PATH = "/__updates";

async function readBody(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as Record<string, unknown>;
}

function reply(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

export async function start(listenPort = 0) {
  const requests: RequestRecord[] = [];
  const sentMessages: Record<string, unknown>[] = [];
  const updates: Record<string, unknown>[] = [];
  const failures = new Map<string, Failure[]>();
  let nextMessageId = 1;
  const server = createServer((request, response) => { void handle(request, response, { requests, sentMessages, updates, failures, nextMessageId: () => nextMessageId++ }); });
  await new Promise<void>((resolve, reject) => server.once("error", reject).listen(listenPort, HOST, resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://${HOST}:${port}`,
    calls: () => requests.map((entry) => ({ ...entry, body: { ...entry.body } })),
    enqueueUpdate: (update: Record<string, unknown>) => updates.push(update),
    sentMessages: () => sentMessages.map((body) => ({ ...body })),
    editedMessages: () => requests.filter((entry) => entry.path.endsWith("/editMessageText")).map((entry) => entry.body),
    failNext: (method: string, status: number, body?: unknown) => failures.set(method, [...(failures.get(method) ?? []), { status, body, successfulCallsBeforeFailure: 0 }]),
    failAfter: (method: string, successfulCalls: number, status: number, body?: unknown) => failures.set(method, [...(failures.get(method) ?? []), { status, body, successfulCallsBeforeFailure: successfulCalls }]),
    failParseMode: (method: string) => failures.set(method, [...(failures.get(method) ?? []), { status: 400, body: { ok: false, description: "Bad Request: can't parse entities: Unsupported start tag" }, successfulCallsBeforeFailure: 0 }]),
    stop: () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
  };
}

async function handle(request: IncomingMessage, response: ServerResponse, state: { requests: RequestRecord[]; sentMessages: Record<string, unknown>[]; updates: Record<string, unknown>[]; failures: Map<string, Failure[]>; nextMessageId: () => number }) {
  const path = new URL(request.url ?? "/", `http://${HOST}`).pathname;
  const method = path.split("/").at(-1) ?? "";
  const body = await readBody(request).catch((): Record<string, unknown> => ({}));
  if (path === CONTROL_UPDATES_PATH) return reply(response, 200, { ok: true, result: state.updates.push(body) });
  state.requests.push({ method: request.method ?? "", path, body });
  const failure = nextFailure(state.failures, method);
  if (failure) return reply(response, failure.status, failure.body ?? { ok: false, description: "failure" });
  if (method === "getUpdates") return reply(response, 200, { ok: true, result: selectUpdates(state.updates, body.offset) });
  if (method === "sendMessage") state.sentMessages.push(body);
  return reply(response, 200, { ok: true, result: method === "sendMessage" ? { message_id: state.nextMessageId() } : true });
}

function nextFailure(failures: Map<string, Failure[]>, method: string) {
  const queue = failures.get(method) ?? [];
  const next = queue[0];
  if (!next) return undefined;
  if (next.successfulCallsBeforeFailure > 0) { next.successfulCallsBeforeFailure -= 1; return undefined; }
  return queue.shift();
}

function selectUpdates(updates: Record<string, unknown>[], offset: unknown) {
  if (typeof offset !== "number") return updates;
  return updates.filter((update) => typeof update.update_id === "number" && update.update_id >= offset);
}
