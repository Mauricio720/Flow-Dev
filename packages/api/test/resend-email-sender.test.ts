import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { EmailSendError } from "../src/application/notifications/emailSender";
import { ResendEmailSender } from "../src/infra/notifications/resendEmailSender";

async function withResend(responseStatus: number, callback: (sender: ResendEmailSender, request: Promise<{ method: string; headers: Record<string, string | string[] | undefined>; body: string }>) => Promise<void>) {
  let resolveRequest!: (request: { method: string; headers: Record<string, string | string[] | undefined>; body: string }) => void;
  const request = new Promise<{ method: string; headers: Record<string, string | string[] | undefined>; body: string }>((resolve) => { resolveRequest = resolve; });
  const server = createServer((incoming, outgoing) => {
    const chunks: Buffer[] = [];
    incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
    incoming.on("end", () => {
      resolveRequest({ method: incoming.method ?? "", headers: incoming.headers, body: Buffer.concat(chunks).toString() });
      outgoing.writeHead(responseStatus, { "Content-Type": "application/json" });
      outgoing.end(responseStatus === 200 ? JSON.stringify({ id: "email_123" }) : JSON.stringify({ message: "failure" }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  try { await callback(new ResendEmailSender({ apiKey: "test-key", from: "Flow <flow@example.com>", apiUrl: `http://127.0.0.1:${port}` }), request); }
  finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

const message = { to: "ana@example.com", subject: "Etapa", html: "<p>Etapa</p>", text: "Etapa", idempotencyKey: "delivery-123" };

describe("ResendEmailSender", () => {
  it("sends the expected request and returns the provider id", async () => {
    await withResend(200, async (sender, request) => {
      await expect(sender.send(message)).resolves.toEqual({ providerId: "email_123" });
      const received = await request;
      expect(received).toMatchObject({ method: "POST", headers: { authorization: "Bearer test-key", "idempotency-key": "delivery-123" } });
      expect(JSON.parse(received.body)).toEqual({ from: "Flow <flow@example.com>", to: ["ana@example.com"], subject: "Etapa", html: "<p>Etapa</p>", text: "Etapa" });
    });
  });
  it.each([[429, "rate_limited", true], [500, "unavailable", true], [401, "unauthorized", false], [403, "unauthorized", false], [422, "rejected", false]] as const)("translates HTTP %i", async (status, code, transient) => {
    await withResend(status, async (sender) => {
      await expect(sender.send(message)).rejects.toMatchObject({ failure: { code, transient } });
    });
  });
  it("translates a network failure as temporary", async () => {
    const sender = new ResendEmailSender({ apiKey: "test", from: "x", apiUrl: "http://127.0.0.1:1" });
    await expect(sender.send(message)).rejects.toMatchObject({ failure: { code: "network", transient: true } } satisfies Partial<EmailSendError>);
  });
});
