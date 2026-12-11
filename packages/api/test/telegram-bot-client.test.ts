import { afterEach, describe, expect, it } from "vitest";
import { TelegramBotClient } from "../src/infra/notifications/telegramBotClient";
import { readTelegramConfig } from "../src/infra/notifications/telegramConfig";
import { start } from "../../apps/web/e2e/fakeTelegram/fakeTelegramServer";

const TOKEN = "test-secret-token";
const buttons = [[{ label: "CSV", data: "a:request:0" }]];
const servers: Array<Awaited<ReturnType<typeof start>>> = [];
afterEach(async () => { await Promise.all(servers.splice(0).map((server) => server.stop())); });

async function fake() {
  const server = await start();
  servers.push(server);
  return { server, client: new TelegramBotClient({ token: TOKEN, username: "flow_bot", apiUrl: server.url }) };
}

describe("TelegramBotClient", () => {
  it("V-11a/b sends a Telegram request with buttons and returns its provider id", async () => {
    const { server, client } = await fake();
    await expect(client.sendMessage({ chatId: 42, text: "Escolha", buttons })).resolves.toEqual({ providerId: "1" });
    expect(server.calls()).toMatchObject([{ method: "POST", path: `/bot${TOKEN}/sendMessage`, body: { chat_id: 42, text: "Escolha", reply_markup: { inline_keyboard: [[{ text: "CSV", callback_data: "a:request:0" }]] } } }]);
  });

  it("V-03a sends HTML parse mode only when requested", async () => {
    const { server, client } = await fake();
    await client.sendMessage({ chatId: 42, text: "<b>aviso</b>", format: "html" });
    await client.sendMessage({ chatId: 42, text: "aviso" });
    expect(server.calls().map((call) => call.body.parse_mode)).toEqual(["HTML", undefined]);
  });

  it("V-03a sends HTML parse mode when editing a message", async () => {
    const { server, client } = await fake();
    await client.editMessageText({ chatId: 42, messageId: 77, text: "<b>feito</b>", format: "html" });
    expect(server.editedMessages()).toEqual([{ chat_id: 42, message_id: 77, text: "<b>feito</b>", parse_mode: "HTML" }]);
  });

  it("edits a message with a serialized inline keyboard", async () => {
    const { server, client } = await fake();
    await client.editMessageText({ chatId: 42, messageId: 77, text: "Escolha", buttons });
    expect(server.editedMessages()).toEqual([{ chat_id: 42, message_id: 77, text: "Escolha", reply_markup: { inline_keyboard: [[{ text: "CSV", callback_data: "a:request:0" }]] } }]);
  });

  it("V-11c translates rate limits and server/network failures", async () => {
    const { server, client } = await fake();
    server.failNext("sendMessage", 429, { ok: false, parameters: { retry_after: 5 } });
    await expect(client.sendMessage({ chatId: 42, text: "x" })).rejects.toMatchObject({ failure: { code: "rate_limited", transient: true, retryAfterSeconds: 5 } });
    server.failNext("sendMessage", 500);
    await expect(client.sendMessage({ chatId: 42, text: "x" })).rejects.toMatchObject({ failure: { code: "unavailable", transient: true } });
    const offline = new TelegramBotClient({ token: TOKEN, username: "bot", apiUrl: "http://127.0.0.1:1" });
    await expect(offline.sendMessage({ chatId: 42, text: "x" })).rejects.toMatchObject({ failure: { code: "network", transient: true } });
  });

  it.each([[401, "unauthorized"], [403, "blocked"], [400, "rejected"]] as const)("V-11d maps HTTP %i to %s", async (status, code) => {
    const { server, client } = await fake();
    server.failNext("sendMessage", status);
    await expect(client.sendMessage({ chatId: 42, text: "x" })).rejects.toMatchObject({ failure: { code, transient: false } });
  });

  it("V-03e maps Telegram entity parsing errors to non-transient bad_format", async () => {
    const { server, client } = await fake();
    server.failNext("sendMessage", 400, { ok: false, description: "Bad Request: can't parse entities: Unsupported start tag" });
    await expect(client.sendMessage({ chatId: 42, text: "<b>quebrado</b>", format: "html" })).rejects.toMatchObject({ failure: { code: "bad_format", transient: false } });
    server.failNext("sendMessage", 400, { ok: false, description: "Bad Request: chat not found" });
    await expect(client.sendMessage({ chatId: 42, text: "x" })).rejects.toMatchObject({ failure: { code: "rejected", transient: false } });
  });

  it("V-11d maps getUpdates conflict and V-11g never includes the token in errors", async () => {
    const { server, client } = await fake();
    server.failNext("getUpdates", 409, { ok: false, description: `invalid ${TOKEN}` });
    await expect(client.getUpdates({ offset: 8, timeoutSeconds: 10 })).rejects.toMatchObject({ code: "conflict", message: "conflict" });
    server.failNext("sendMessage", 401, { ok: false, description: TOKEN });
    await expect(client.sendMessage({ chatId: 42, text: "x" })).rejects.toThrow(new RegExp(`^(?!.*${TOKEN}).*$`));
  });

  it("reads Telegram config only when a token is configured", () => {
    expect(readTelegramConfig({ TELEGRAM_BOT_TOKEN: "  secret ", TELEGRAM_BOT_USERNAME: "@flow_bot" })).toEqual({ token: "secret", username: "flow_bot", apiUrl: "https://api.telegram.org" });
    expect(readTelegramConfig({})).toBeNull();
    expect(readTelegramConfig({ TELEGRAM_BOT_TOKEN: "secret" })).toBeNull();
  });
});
