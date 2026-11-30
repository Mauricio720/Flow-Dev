import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

const HOST = "127.0.0.1";
const OK_STATUS = 200;
const UNAUTHORIZED_STATUS = 401;
const NOT_FOUND_STATUS = 404;
const SENT_EMAILS_PATH = "/__emails";
const SEND_PATH = "/emails";

export type FakeResendEmail = { from: string; to: string[]; subject: string; html: string; text: string; idempotencyKey: string | null };

async function readJson(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

function reply(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

async function accept(request: IncomingMessage, response: ServerResponse, input: { apiKey: string; emails: FakeResendEmail[] }) {
  if (request.headers.authorization !== `Bearer ${input.apiKey}`) return reply(response, UNAUTHORIZED_STATUS, { name: "restricted_api_key", message: "API key is invalid" });
  const body = await readJson(request);
  const idempotencyKey = String(request.headers["idempotency-key"] ?? "") || null;
  const known = input.emails.findIndex((email) => idempotencyKey !== null && email.idempotencyKey === idempotencyKey);
  if (known < 0) input.emails.push({ from: body.from, to: body.to, subject: body.subject, html: body.html, text: body.text, idempotencyKey });
  reply(response, OK_STATUS, { id: `fake-email-${known < 0 ? input.emails.length : known + 1}` });
}

export async function startFakeResend(port: number, apiKey: string) {
  const emails: FakeResendEmail[] = [];
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", `http://${HOST}`).pathname;
    if (request.method === "GET" && path === SENT_EMAILS_PATH) return reply(response, OK_STATUS, emails);
    if (request.method === "POST" && path === SEND_PATH) return void accept(request, response, { apiKey, emails }).catch((error: unknown) => reply(response, 500, { message: String(error) }));
    reply(response, NOT_FOUND_STATUS, { message: "Not Found" });
  });
  await new Promise<void>((resolve, reject) => server.once("error", reject).listen(port, HOST, resolve));
  return async () => { await new Promise((resolve) => server.close(resolve)); };
}
